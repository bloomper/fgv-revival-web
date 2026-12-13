import { Fragment } from "react";
import { participantNicknames } from "@/lib/participant/contact";

/**
 * A participant's name with the nicknames set off between the first and the last name, as Spexipedia shows names: in
 * italics, between quotes that step back a little. `participantName` is the same as text.
 */
export function ParticipantName({
  person,
}: {
  person: { firstName: string; lastName: string; nickName?: string | null };
}) {
  const words = [
    person.firstName,
    ...participantNicknames(person).map((nickname) => (
      <span
        key={nickname}
        className="italic"
        data-nickname=""
      >
        <span className="opacity-60">”</span>
        {nickname}
        <span className="opacity-60">”</span>
      </span>
    )),
    person.lastName,
  ].filter(Boolean);

  return (
    <>
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          {word}
        </Fragment>
      ))}
    </>
  );
}
