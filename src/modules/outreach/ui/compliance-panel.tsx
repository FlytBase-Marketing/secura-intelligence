import { ActionForm, Banner, Button, DetailList, Field, formatDay, H3, Input, Muted, Small, Stack, TextArea } from "@/shared/kit";
import { getCurrentAppUser } from "@/modules/admin/server";
import { recordGdprSignoffAction } from "../server/compliance-actions";
import { getGdprSignoff } from "../server/compliance";

/** Settings › GDPR sign-off (NFR-5): admins record it; everyone else sees the state. */
export async function ComplianceSettingsPanel() {
  const [gdpr, me] = await Promise.all([getGdprSignoff(), getCurrentAppUser()]);
  const isAdmin = me.user?.role === "admin";
  return (
    <Stack gap={4}>
      <Muted>
        No email may be sent from Outreach to an account in the EU or EEA until GDPR legal sign-off is recorded here.
      </Muted>
      {gdpr ? (
        <DetailList
          rows={[
            { label: "Status", value: "Recorded" },
            { label: "Signed by", value: gdpr.signedBy },
            { label: "Signed on", value: formatDay(gdpr.signedOn) },
            {
              label: "Document",
              value: /^https?:\/\//.test(gdpr.document) ? (
                <a href={gdpr.document} target="_blank" rel="noreferrer noopener">
                  {gdpr.document}
                </a>
              ) : (
                gdpr.document
              ),
            },
            { label: "Recorded", value: formatDay(gdpr.recordedAt) },
          ]}
        />
      ) : (
        <Banner>GDPR legal sign-off for EU and EEA contacts: Not recorded.</Banner>
      )}
      {isAdmin ? (
        <ActionForm action={recordGdprSignoffAction}>
            <Stack gap={3}>
              <H3>{gdpr ? "Record a new sign-off" : "Record GDPR sign-off"}</H3>
              <Field label="Signed by" hint="The lawyer or officer who gave the sign-off.">
                <Input name="signed_by" required maxLength={200} />
              </Field>
              <Field label="Signed on">
                <Input name="signed_on" type="date" required />
              </Field>
              <Field label="Document" hint="A link to the signed document, or where it is kept.">
                <TextArea name="document" required rows={2} maxLength={1000} />
              </Field>
              <div>
                <Button type="submit" variant="primary">
                  Record GDPR sign-off
                </Button>
              </div>
            </Stack>
        </ActionForm>
      ) : (
        <Small>Only an admin can record the GDPR sign-off.</Small>
      )}
    </Stack>
  );
}
