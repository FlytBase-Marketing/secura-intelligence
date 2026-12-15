"use client";

import { ActionForm, Button, Checkbox, ChoiceList, Field, Input, Modal, Row, Select, Stack, TextArea } from "@/shared/kit";
import { addFrameworkAction, buildReportAction, decideCountryFactAction, proposeCountryFactAction, setCountryPriorityAction } from "../server/actions";
import { COUNTRY_PRIORITY_WORDS as PW } from "@/shared/ui/words";
import { COUNTRY_FACT_SECTIONS, FACT_REJECT_REASONS, FACT_REJECT_WORDS, RULE_LEVELS, RULE_LEVEL_WORDS, SECTION_WORDS, type CountryFactSection } from "../rules/vocab";

// Client leaves for Markets and the country record (V7-5). Every write is a
// server action that calls an audited RPC; buttons are hidden from people the
// RPC would refuse, and the RPC refuses anyway.

const PRIORITY_CHOICES = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "", label: PW.useCalculated, description: "Clears the override." },
];

export function SetPriorityButton({ country, countryName, current, computed }: { country: string; countryName: string; current: string | null; computed: string }) {
  return (
    <Modal trigger={PW.override} triggerVariant="text" title={PW.overrideTitle(countryName)} description={PW.overrideAbout(computed)}>
      {(close) => (
        <ActionForm action={setCountryPriorityAction} onDone={close}>
          {(pending) => (
            <Stack gap={4}>
              <input type="hidden" name="country" value={country} />
              <ChoiceList name="priority" choices={PRIORITY_CHOICES} defaultValue={current ?? ""} />
              <Field label="Reason">
                <TextArea name="reason" required rows={3} />
              </Field>
              <Row justify="end">
                <Button onClick={close}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  Save
                </Button>
              </Row>
            </Stack>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

/** Accept / Reject on a proposed fact or framework (approver). Rule facts ask whether the rule covers police or fire. */
export function DecideButtons({ id, country, kind = "fact", ruleFact, coversPoliceFire }: { id: string; country: string; kind?: "fact" | "framework"; ruleFact?: boolean; coversPoliceFire?: boolean | null }) {
  return (
    <Row gap={2}>
      {ruleFact ? (
        <Modal trigger="Accept" title="Accept this rule" description="Say whether the rule covers police or fire. A legally binding rule that does can lower the country's priority.">
          {(close) => (
            <ActionForm action={decideCountryFactAction} onDone={close}>
              {(pending) => (
                <Stack gap={4}>
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="country" value={country} />
                  <input type="hidden" name="decision" value="accepted" />
                  <input type="hidden" name="coversPoliceFire" value="false" />
                  <Checkbox name="coversPoliceFire" label="Covers police or fire" defaultChecked={coversPoliceFire === true} />
                  <Row justify="end">
                    <Button onClick={close}>Cancel</Button>
                    <Button type="submit" variant="primary" disabled={pending}>
                      Accept
                    </Button>
                  </Row>
                </Stack>
              )}
            </ActionForm>
          )}
        </Modal>
      ) : (
        <ActionForm action={decideCountryFactAction}>
          {(pending) => (
            <>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="country" value={country} />
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="decision" value="accepted" />
              <Button type="submit" disabled={pending}>
                Accept
              </Button>
            </>
          )}
        </ActionForm>
      )}
      <Modal trigger="Reject" title="Reject this fact" description="Choose why. Rejected facts stay in the audit log.">
        {(close) => (
          <ActionForm action={decideCountryFactAction} onDone={close}>
            {(pending) => (
              <Stack gap={4}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="country" value={country} />
                <input type="hidden" name="kind" value={kind} />
                <input type="hidden" name="decision" value="rejected" />
                <ChoiceList name="reason" choices={FACT_REJECT_REASONS.map((r) => ({ value: r, label: FACT_REJECT_WORDS[r] }))} />
                <Row justify="end">
                  <Button onClick={close}>Cancel</Button>
                  <Button type="submit" variant="primary" disabled={pending}>
                    Reject
                  </Button>
                </Row>
              </Stack>
            )}
          </ActionForm>
        )}
      </Modal>
    </Row>
  );
}

const PAGE_HINT = "The page's web address. Save the page first with Add page.";
const QUOTE_HINT = "Copy the words exactly from the saved page. They are checked against it.";

export function AddFactButton({ country, section }: { country: string; section: CountryFactSection }) {
  return (
    <Modal trigger="Add a fact" title="Add a fact" description="Every fact needs a saved page and the words on it. It shows as Pending review until an approver accepts it.">
      {(close) => (
        <ActionForm action={proposeCountryFactAction} onDone={close}>
          {(pending) => (
            <Stack gap={3}>
              <input type="hidden" name="country" value={country} />
              <Field label="Section">
                <Select name="section" defaultValue={section} options={COUNTRY_FACT_SECTIONS.map((s) => ({ value: s, label: SECTION_WORDS[s] }))} />
              </Field>
              <Field label="Label" hint="For a money band, the amount (e.g. Under €30,000).">
                <Input name="label" required />
              </Field>
              <Field label="Fact" hint="For a money band, the procedure.">
                <TextArea name="fact" required rows={3} />
              </Field>
              <Field label="Implications">
                <TextArea name="meansForUs" rows={2} />
              </Field>
              <Field label="Approvers" hint="Money bands only.">
                <Input name="whoDecides" />
              </Field>
              <Field label="Rules on Chinese drones" hint="For a rule that can limit DJI docks.">
                <Select name="ruleLevel" placeholder="Not a rule on Chinese drones" options={RULE_LEVELS.map((l) => ({ value: l, label: RULE_LEVEL_WORDS[l].label }))} />
              </Field>
              <Checkbox name="coversPoliceFire" label="Covers police or fire" />
              <Field label="Saved page" hint={PAGE_HINT}>
                <Input name="page" required />
              </Field>
              <Field label="Quote" hint={QUOTE_HINT}>
                <TextArea name="quote" required rows={3} />
              </Field>
              <Row justify="end">
                <Button onClick={close}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  Add fact
                </Button>
              </Row>
            </Stack>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function AddFrameworkButton({ country }: { country: string }) {
  return (
    <Modal trigger="Add framework" title="Add framework" description="A framework agreement or purchasing system, with its saved page and the words on it. It shows as Pending review until an approver accepts it.">
      {(close) => (
        <ActionForm action={addFrameworkAction} onDone={close}>
          {(pending) => (
            <Stack gap={3}>
              <input type="hidden" name="country" value={country} />
              <Field label="Framework">
                <Input name="name" required />
              </Field>
              <Field label="Eligible buyers">
                <Input name="whoCanBuy" />
              </Field>
              <Field label="Value">
                <Input name="value" />
              </Field>
              <Field label="Term">
                <Input name="term" />
              </Field>
              <Field label="Suppliers">
                <Input name="holders" />
              </Field>
              <Field label="Saved page" hint={PAGE_HINT}>
                <Input name="page" required />
              </Field>
              <Field label="Quote" hint={QUOTE_HINT}>
                <TextArea name="quote" required rows={3} />
              </Field>
              <Row justify="end">
                <Button onClick={close}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  Add framework
                </Button>
              </Row>
            </Stack>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}

export function BuildReportButton() {
  return (
    <Modal
      trigger="Build report"
      triggerVariant="primary"
      title="Build report"
      description="This records the request as Proposed. The report generator builds the file from accepted facts and uploads it as a new dated version."
    >
      {(close) => (
        <ActionForm action={buildReportAction} onDone={close}>
          {(pending) => (
            <Stack gap={3}>
              <Field label="Report">
                <Input name="name" required defaultValue="Europe DJI Dock Leads" />
              </Field>
              <Field label="Covers">
                <Input name="covers" required defaultValue="Europe" />
              </Field>
              <Row justify="end">
                <Button onClick={close}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={pending}>
                  Build report
                </Button>
              </Row>
            </Stack>
          )}
        </ActionForm>
      )}
    </Modal>
  );
}
