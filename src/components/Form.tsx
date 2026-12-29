'use client';

import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Divide, PersonStanding, Trash } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { parseAmount, parseCount } from '@/lib/parse';
import {
  amountErrorMessage,
  amountSeparatorMessage,
  countErrorMessage,
  formErrorMessage,
  isMalformedAmount,
  nameErrorMessage,
  validateForm,
  type FormErrors,
  type Row,
} from '@/lib/validate';
import type { Locale } from '@/lib/locale';

type Props = {
  rows: Row[];
  setRows: (rows: Row[]) => void;
  anon: string;
  setAnon: (anon: string) => void;
  calculate: (rows: Row[], anon: string) => ReturnType<typeof validateForm>;
};

export default function FormComponent({ rows, setRows, anon, setAnon, calculate }: Props) {
  const t = useTranslations('FormComponent');
  const locale = useLocale() as Locale;
  const [errors, setErrors] = useState<FormErrors | null>(null);
  const firstField = useRef<HTMLInputElement>(null);

  const updateRow = (index: number, patch: Partial<Row>) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    setRows(next);
  };

  const handleAdd = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setRows([...rows, { name: '', paid: '' }]);
  };

  const handleRemove = (index: number, event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (rows.length === 1) {
      setRows([{ name: '', paid: '' }]);
      return;
    }
    setRows(rows.filter((_, i) => i !== index));
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setRows([{ name: '', paid: '' }]);
    setAnon('0');
    setErrors(null);
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = calculate(rows, anon);
    if (!result.ok) {
      setErrors(result.errors);
      firstField.current?.focus();
      return;
    }
    setErrors(null);
  };

  const paidMessage = (error: NonNullable<FormErrors['rows'][number]['paid']>, raw: string) => {
    if (error === 'invalid' && isMalformedAmount(error, raw)) return amountSeparatorMessage(locale);
    return amountErrorMessage(error, locale);
  };

  return (
    <Card className='w-11/12 max-w-[500px]'>
      <CardHeader className='text-center sm:text-left'>
        <div className='flex items-center justify-center sm:justify-start gap-2 mb-2'>
          <CardTitle className='text-2xl font-bold '>{t('dividizkyTitle')}</CardTitle>
          <Divide className='h-8 w-8 -rotate-45 text-primary' />
        </div>
        <CardDescription>{t('cardDescription')}</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className='space-y-4'>
          {errors?.form ? <p className='text-sm text-destructive'>{formErrorMessage(errors.form, locale)}</p> : null}
          {errors?.summary && !errors.form ? (
            <p className='text-sm text-destructive' role='alert'>
              {locale === 'en' ? 'Check the highlighted fields.' : 'Revisá los campos marcados.'}
            </p>
          ) : null}
          {rows.map((row, index) => (
            <div key={index} className='flex gap-1 sm:gap-4'>
              <div className='w-2/3 space-y-1'>
                <Label className='sr-only' htmlFor={`name-${index}`}>
                  {t('namePlaceholder')}
                </Label>
                <Input
                  ref={index === 0 ? firstField : undefined}
                  id={`name-${index}`}
                  value={row.name}
                  placeholder={t('namePlaceholder')}
                  aria-invalid={!!errors?.rows[index]?.name}
                  onChange={(e) => updateRow(index, { name: e.target.value })}
                />
                {errors?.rows[index]?.name ? (
                  <p className='text-xs text-destructive'>{nameErrorMessage(errors.rows[index].name!, locale)}</p>
                ) : null}
              </div>
              <div className='w-1/3 space-y-1'>
                <Label className='sr-only' htmlFor={`paid-${index}`}>
                  {t('expensePlaceholder')}
                </Label>
                <Input
                  id={`paid-${index}`}
                  inputMode='decimal'
                  autoComplete='off'
                  placeholder={t('expensePlaceholder')}
                  value={row.paid}
                  aria-invalid={!!errors?.rows[index]?.paid}
                  onChange={(e) => updateRow(index, { paid: e.target.value })}
                  onBlur={() => {
                    const parsed = parseAmount(row.paid, locale);
                    if (parsed.ok && row.paid.trim() !== '') {
                      const formatted =
                        locale === 'en'
                          ? (parsed.cents / 100).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : (parsed.cents / 100).toLocaleString('es-AR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            });
                      updateRow(index, { paid: formatted });
                    }
                  }}
                />
                {errors?.rows[index]?.paid ? (
                  <p className='text-xs text-destructive'>{paidMessage(errors.rows[index].paid!, row.paid)}</p>
                ) : null}
              </div>
              <Button
                variant='outline'
                size='icon'
                type='button'
                aria-label={`${locale === 'en' ? 'Remove' : 'Quitar a'} ${row.name || t('namePlaceholder')}`}
                onClick={(e) => handleRemove(index, e)}
              >
                <Trash className='h-4 w-4' />
              </Button>
            </div>
          ))}
          <Button onClick={handleAdd} type='button' variant='outline' className='w-full'>
            + {t('addPersonButton')}
          </Button>
          <div className='flex flex-col sm:flex-row items-center justify-between gap-4'>
            <Label className='text-center sm:text-left sm:w-2/3' htmlFor='anon'>
              {t('personNotPayLabel')}
            </Label>
            <Input
              id='anon'
              className='w-full sm:w-1/3'
              inputMode='numeric'
              value={anon}
              aria-invalid={!!errors?.anon}
              onChange={(e) => setAnon(e.target.value)}
              onBlur={() => {
                const parsed = parseCount(anon);
                if (parsed.ok) setAnon(String(parsed.n));
              }}
            />
            <PersonStanding className='hidden sm:block sm:mx-1 h-6 w-6' />
          </div>
          {errors?.anon ? (
            <p className='text-xs text-destructive text-right'>{countErrorMessage(errors.anon, locale)}</p>
          ) : null}
        </CardContent>
        <CardFooter className='flex justify-between'>
          <Button type='button' variant='destructive' onClick={handleClear}>
            {t('clearButton')}
          </Button>
          <Button type='submit'>{t('calculateButton')}</Button>
        </CardFooter>
      </form>
    </Card>
  );
}
