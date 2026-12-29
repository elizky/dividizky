'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatCents } from '@/lib/parse';
import { displayName, remainderNote, type Settlement } from '@/lib/settle';
import { buildShareText, settledCopy } from '@/lib/share';
import type { Locale } from '@/lib/locale';
import { CircleDollarSign, CircleUser, PersonStanding } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

type Props = {
  settlement: Settlement;
  onEdit: () => void;
  onClear: () => void;
};

const Results = ({ settlement, onEdit, onClear }: Props) => {
  const t = useTranslations('ResultsComponent');
  const locale = useLocale() as Locale;
  const fmt = (c: number) => formatCents(c, locale);
  const majorityShare =
    settlement.r > settlement.n - settlement.r ? settlement.base + 1 : settlement.base;
  const named = settlement.parts.filter((p) => !p.anon);

  const details = [
    { icon: <CircleDollarSign className='h-4 w-4' />, title: t('totalExpense'), value: fmt(settlement.total) },
    { icon: <CircleUser className='h-4 w-4' />, title: t('totalParticipants'), value: settlement.n },
    {
      icon: <PersonStanding className='h-4 w-4' />,
      title: t('totalPerParticipant'),
      value: fmt(majorityShare),
    },
  ];

  const share = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(buildShareText(settlement, locale))}`;
    window.open(url, '_blank');
  };

  const rem = remainderNote(settlement, locale);

  return (
    <Card className='overflow-hidden border-dashed border-2 shadow-none w-[300px] sm:w-96'>
      <CardHeader className='flex flex-row items-start bg-muted/50'>
        <CardTitle className='group flex items-center gap-2 text-lg'>{t('dividizky')}</CardTitle>
      </CardHeader>
      <CardContent className='p-6 text-sm'>
        <div className='grid gap-3'>
          <ul className='grid gap-3'>
            {details.map((detail) => (
              <li key={detail.title} className='flex items-center justify-between'>
                <span className='text-muted-foreground flex items-center gap-2'>
                  {detail.icon}
                  {detail.title}
                </span>
                <span>{detail.value}</span>
              </li>
            ))}
          </ul>
          <Separator className='my-2' />
          <ul className='grid gap-3'>
            {named.map((part) => (
              <li key={part.id} className='flex items-center justify-between'>
                <span className='text-muted-foreground'>{displayName(part, settlement.parts, locale)}</span>
                {part.balance >= 0 ? (
                  <span className='text-green-500'>{fmt(part.balance)}</span>
                ) : (
                  <span>−{fmt(-part.balance)}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
        <Separator className='my-4' />
        <div className='grid gap-3'>
          <div className='font-semibold'>{t('dividizky')}</div>
          {settlement.payments.length === 0 ? (
            <p>{settledCopy(locale)}</p>
          ) : (
            <ul className='grid gap-2'>
              {settlement.payments.map((payment, index) => (
                <li key={index} className='flex justify-between text-muted-foreground'>
                  <span>
                    {displayName(payment.from, settlement.parts, locale)} →{' '}
                    {displayName(payment.to, settlement.parts, locale)}
                  </span>
                  <span className='font-semibold'>{fmt(payment.cents)}</span>
                </li>
              ))}
            </ul>
          )}
          {rem ? <p className='text-muted-foreground text-xs'>{rem}</p> : null}
        </div>
      </CardContent>
      <CardFooter className='flex justify-between items-center border-t bg-muted/50 px-6 py-3'>
        <Button onClick={onClear} variant='destructive'>
          {t('clearButton')}
        </Button>
        <div className='flex gap-2'>
          <Button onClick={onEdit} variant='secondary'>
            {locale === 'en' ? 'Edit' : 'Editar'}
          </Button>
          <Button onClick={share} variant='default'>
            {t('shareButton')}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};

export default Results;
