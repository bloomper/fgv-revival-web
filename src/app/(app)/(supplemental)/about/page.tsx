import { connection } from "next/server";
import { AboutPage } from "@bloomper/fgv-web-ui/shell/about-page";

const CONTRIBUTORS = [
  {
    name: "Anders Jacobsson",
    nickName: "Colgate",
    image: "https://gravatar.com/avatar/5e07c325b41e9551493953c3b6eb37b71d93141c3bad22556487cd9a3989510b?s=200",
  },
  {
    name: "Dan Engström",
    nickName: "Danne",
    image:
      "https://lh3.googleusercontent.com/a-/ALV-UjW_Gj67POmMZgrnchgb52aIIyUsGhHGGlyFnezU80gnA5knun8=s480-p-k-rw-no",
  },
];

export default async function Page() {
  await connection();

  return (
    <AboutPage
      feedbackEmail={process.env.FEEDBACK_EMAIL ?? ""}
      contributors={CONTRIBUTORS}
    />
  );
}
