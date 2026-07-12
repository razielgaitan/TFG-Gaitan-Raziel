import {
  Directive,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({
  selector: '[appTooltip]',
  standalone: true,
})
export class TooltipDirective implements OnDestroy {
  appTooltip    = input.required<string>();
  tooltipPos    = input<'top' | 'bottom' | 'left' | 'right'>('top');

  private el         = inject(ElementRef<HTMLElement>);
  private platformId = inject(PLATFORM_ID);

  private tooltip: HTMLElement | null = null;
  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  @HostListener('mouseenter')
  onEnter(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this._clearTimers();
    this.showTimer = setTimeout(() => this._show(), 220);
  }

  @HostListener('mouseleave')
  onLeave(): void {
    this._clearTimers();
    this.hideTimer = setTimeout(() => this._hide(), 80);
  }

  @HostListener('click')
  onClick(): void {
    this._clearTimers();
    this._hide();
  }

  private _show(): void {
    if (this.tooltip || !this.appTooltip()) return;

    const tip = document.createElement('div');
    tip.textContent = this.appTooltip();
    Object.assign(tip.style, {
      position:        'fixed',
      zIndex:          '99999',
      pointerEvents:   'none',
      background:      '#1e293b',
      color:           '#f8fafc',
      fontSize:        '12px',
      fontWeight:      '500',
      fontFamily:      "'Segoe UI', system-ui, sans-serif",
      lineHeight:      '1.4',
      padding:         '6px 11px',
      borderRadius:    '7px',
      whiteSpace:      'nowrap',
      boxShadow:       '0 4px 12px rgba(0,0,0,0.18)',
      opacity:         '0',
      transition:      'opacity 0.15s ease',
    });

    const arrow = document.createElement('div');
    Object.assign(arrow.style, {
      position:   'absolute',
      width:      '0',
      height:     '0',
      pointerEvents: 'none',
    });
    tip.appendChild(arrow);
    document.body.appendChild(tip);
    this.tooltip = tip;

    requestAnimationFrame(() => {
      if (!this.tooltip) return;
      this._position(tip, arrow);
      tip.style.opacity = '1';
    });
  }

  private _position(tip: HTMLElement, arrow: HTMLElement): void {
    const host   = this.el.nativeElement.getBoundingClientRect();
    const tw     = tip.offsetWidth;
    const th     = tip.offsetHeight;
    const gap    = 8;
    const arrowSize = 5;
    const pos    = this.tooltipPos();

    let top: number, left: number;
    let arrowStyles: Partial<CSSStyleDeclaration> = {};

    switch (pos) {
      case 'bottom':
        top  = host.bottom + gap;
        left = host.left + host.width / 2 - tw / 2;
        arrowStyles = {
          top: `${-arrowSize}px`, left: `${tw / 2 - arrowSize}px`,
          borderLeft: `${arrowSize}px solid transparent`,
          borderRight: `${arrowSize}px solid transparent`,
          borderBottom: `${arrowSize}px solid #1e293b`,
        };
        break;
      case 'left':
        top  = host.top + host.height / 2 - th / 2;
        left = host.left - tw - gap;
        arrowStyles = {
          top: `${th / 2 - arrowSize}px`, right: `${-arrowSize}px`,
          borderTop: `${arrowSize}px solid transparent`,
          borderBottom: `${arrowSize}px solid transparent`,
          borderLeft: `${arrowSize}px solid #1e293b`,
        };
        break;
      case 'right':
        top  = host.top + host.height / 2 - th / 2;
        left = host.right + gap;
        arrowStyles = {
          top: `${th / 2 - arrowSize}px`, left: `${-arrowSize}px`,
          borderTop: `${arrowSize}px solid transparent`,
          borderBottom: `${arrowSize}px solid transparent`,
          borderRight: `${arrowSize}px solid #1e293b`,
        };
        break;
      default: // top
        top  = host.top - th - gap;
        left = host.left + host.width / 2 - tw / 2;
        arrowStyles = {
          bottom: `${-arrowSize}px`, left: `${tw / 2 - arrowSize}px`,
          borderLeft: `${arrowSize}px solid transparent`,
          borderRight: `${arrowSize}px solid transparent`,
          borderTop: `${arrowSize}px solid #1e293b`,
        };
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    left = Math.max(8, Math.min(left, vw - tw - 8));
    top  = Math.max(8, Math.min(top,  vh - th - 8));

    Object.assign(tip.style, { top: `${top}px`, left: `${left}px` });
    Object.assign(arrow.style, arrowStyles);
  }

  private _hide(): void {
    if (!this.tooltip) return;
    const tip = this.tooltip;
    this.tooltip = null;
    tip.style.opacity = '0';
    setTimeout(() => tip.remove(), 150);
  }

  private _clearTimers(): void {
    if (this.showTimer) { clearTimeout(this.showTimer); this.showTimer = null; }
    if (this.hideTimer) { clearTimeout(this.hideTimer); this.hideTimer = null; }
  }

  ngOnDestroy(): void {
    this._clearTimers();
    this._hide();
  }
}
