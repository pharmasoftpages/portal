import { type JSX } from 'solid-js';

interface Props {
  label: string;
  ariaLabel?: string;
  variant?: 'free' | 'preview';
  hidden?: boolean;
  class?: string;
  onPointerEnter?: JSX.EventHandlerUnion<HTMLDivElement, PointerEvent>;
  onPointerLeave?: JSX.EventHandlerUnion<HTMLDivElement, PointerEvent>;
  onPointerDown?: JSX.EventHandlerUnion<HTMLDivElement, PointerEvent>;
  onPointerUp?: JSX.EventHandlerUnion<HTMLDivElement, PointerEvent>;
  onPointerCancel?: JSX.EventHandlerUnion<HTMLDivElement, PointerEvent>;
  onTouchStart?: JSX.EventHandlerUnion<HTMLDivElement, TouchEvent>;
  onTouchEnd?: JSX.EventHandlerUnion<HTMLDivElement, TouchEvent>;
  onDragOver?: JSX.EventHandlerUnion<HTMLDivElement, DragEvent>;
  onDragLeave?: JSX.EventHandlerUnion<HTMLDivElement, DragEvent>;
}

export function CornerRibbon(props: Props) {
  const variant = () => props.variant ?? 'free';
  return (
    <div
      class={`tpl-ribbon-free ${variant() === 'preview' ? 'tpl-ribbon-preview no-print' : ''} ${props.hidden ? 'is-hidden' : ''} ${props.class ?? ''}`.trim()}
      aria-label={props.ariaLabel ?? props.label}
      onPointerEnter={props.onPointerEnter}
      onPointerLeave={props.onPointerLeave}
      onPointerDown={props.onPointerDown}
      onPointerUp={props.onPointerUp}
      onPointerCancel={props.onPointerCancel}
      onTouchStart={props.onTouchStart}
      onTouchEnd={props.onTouchEnd}
      onDragOver={props.onDragOver}
      onDragLeave={props.onDragLeave}
    >
      {props.label}
    </div>
  );
}
