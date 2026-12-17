#!/usr/bin/env bash
# Rebuild the master data: clean -> build_master -> verify (must be 0 fails) -> export_sheet.
# Run from anywhere: ./pipeline.sh
# Writes event-views/master/sheet-exports/att.json and event-views/master/master.xlsx.
# It does NOT run dockmap.py (that rewrites events.json and sweep/dock-map.json; run it only when a dock list changes).
set -euo pipefail
cd "$(dirname "$0")"
PY=.venv/bin/python
if [ ! -x "$PY" ]; then python3 -m venv .venv && .venv/bin/pip -q install openpyxl; fi
EV=event-views
WORK=.work; mkdir -p "$WORK"

echo "1/4 clean.py"
$PY $EV/clean.py $EV/events.json $WORK/clean.json > /dev/null

echo "2/4 build_master.py"
$PY $EV/master/build_master.py $EV/master/sheet-exports $WORK/clean.json $WORK/att.json > $WORK/build.log
$PY -I -c "import json,sys;s=json.load(open(sys.argv[1]))['stats'];print('rows',s['rows'],'| possible duplicates',len(s['dupes']))" $WORK/att.json

echo "3/4 verify.py (on the new att.json, before it replaces the old one)"
rm -rf $WORK/v && mkdir -p $WORK/v
cp $WORK/att.json $EV/master/sheet-exports/matches.json $EV/master/sheet-exports/competitors.json $EV/master/sheet-exports/top20.json $WORK/v/
VOUT=$(cd $WORK/v && ../../$PY ../../$EV/master/verify.py)
echo "$VOUT" > $WORK/verify.log
echo "$VOUT" | grep -i "fails"
if echo "$VOUT" | grep -Eiq "fails [1-9]"; then
  echo "verify FAILED: att.json NOT replaced. See $WORK/verify.log"; exit 1
fi

echo "4/4 export_sheet.py"
cp $WORK/att.json $EV/master/sheet-exports/att.json
$PY $EV/master/export_sheet.py $EV/events.json $EV/master/sheet-exports/att.json $EV/master/master.xlsx
echo "Done. att.json and master.xlsx updated. Upload master.xlsx to the master Sheet (see memory/master-data.md)."
