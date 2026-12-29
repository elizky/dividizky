import type { ParseError } from './parse';
import { isMalformedAmount, type FormErrors } from './validate';

export function nameErrorKey(error: ParseError): 'nameEmpty' | 'nameTooLong' | 'nameInvalid' {
  if (error === 'empty') return 'nameEmpty';
  if (error === 'tooLong') return 'nameTooLong';
  return 'nameInvalid';
}

export function amountErrorKey(
  error: ParseError,
  raw: string
): 'amountEmpty' | 'amountNegative' | 'amountDecimals' | 'amountInvalid' | 'amountSeparators' | 'amountTooBig' {
  if (error === 'empty') return 'amountEmpty';
  if (error === 'negative') return 'amountNegative';
  if (error === 'decimals') return 'amountDecimals';
  if (error === 'tooBig') return 'amountTooBig';
  if (isMalformedAmount(error, raw)) return 'amountSeparators';
  return 'amountInvalid';
}

export function countErrorKey(error: ParseError): 'countInteger' | 'countNegative' | 'countTooBig' {
  if (error === 'negative') return 'countNegative';
  if (error === 'tooBig') return 'countTooBig';
  return 'countInteger';
}

export function formErrorKey(
  error: NonNullable<FormErrors['form']>
): 'minPeople' | 'zeroTotal' | 'tooManyNamed' {
  return error;
}
