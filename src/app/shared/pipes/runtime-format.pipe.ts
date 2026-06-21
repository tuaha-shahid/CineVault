import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'cvRuntime',
  standalone: true
})
export class RuntimeFormatPipe implements PipeTransform {
  transform(minutes: number | null | undefined, format: 'minutes' | 'hours' = 'hours'): string {
    if (minutes == null) return '';
    return `${minutes} min`;
  }
}
