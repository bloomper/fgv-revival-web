import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FormValidation } from "@bloomper/fgv-web-ui/shell/form-validation";
import { DateInput } from "@/components/date-input.client";

describe("DateInput", () => {
  it("names the expected format of a date field", () => {
    render(
      <form>
        <FormValidation />
        <DateInput
          aria-label="day"
          defaultValue="14/2 1975"
        />
      </form>
    );
    const day = screen.getByRole<HTMLInputElement>("textbox", { name: "day" });

    day.checkValidity();
    expect(day.validationMessage).toBe('patternWithHint:{"hint":"datePlaceholder"}');
  });
});
