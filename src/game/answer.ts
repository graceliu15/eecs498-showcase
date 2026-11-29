export interface UppercaseSelection {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

export function uppercaseInput(
  value: string,
  selectionStart: number,
  selectionEnd: number,
): UppercaseSelection {
  return {
    value: value.toUpperCase(),
    selectionStart: value.slice(0, selectionStart).toUpperCase().length,
    selectionEnd: value.slice(0, selectionEnd).toUpperCase().length,
  };
}

export function answersMatch(input: string, answer: string): boolean {
  return input.trim().toUpperCase() === answer.trim().toUpperCase();
}
