import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'currencyEs', standalone: true, pure: true })
export class CurrencyEsPipe implements PipeTransform {
  transform(value: string | number | null | undefined): string {
    return `$ ${(+(value ?? 0)).toLocaleString('es-AR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  }
}
