import { $markAttr, $markSchema, $command } from '@milkdown/utils';
import { toggleMark } from '@milkdown/prose/commands';
import type { Ctx } from '@milkdown/ctx';
import type { MarkType } from '@milkdown/prose/model';

export const textColorAttr = $markAttr('textColor');

export const textColorSchema = $markSchema('textColor', (ctx) => ({
  attrs: {
    color: {
      default: null,
    },
  },
  parseDOM: [
    {
      tag: 'span[data-text-color]',
      getAttrs: (dom) => ({
        color: (dom as HTMLElement).getAttribute('data-text-color'),
      }),
    },
    {
      style: 'color',
      getAttrs: (value) => {
        if (typeof value === 'string' && value) {
          return { color: value };
        }
        return false;
      },
    },
  ],
  toDOM: (mark) => [
    'span',
    {
      'data-text-color': mark.attrs.color,
      style: `color: ${mark.attrs.color}`,
      ...ctx.get(textColorAttr.key)(mark),
    },
  ],
  parseMarkdown: {
    match: () => false,
    runner: () => {
      // HTML parsing is handled by commonmark
    },
  },
  toMarkdown: {
    match: (mark) => mark.type.name === 'textColor',
    runner: (state, mark, _node) => {
      const color = mark.attrs.color;
      if (color) {
        state.withMark(mark, 'html', `<span style="color: ${color}">`);
      }
    },
  },
}));

export const setTextColorCommand = $command(
  'SetTextColor',
  (ctx: Ctx) =>
    (color?: string | null) =>
    (state, dispatch) => {
      if (!dispatch) return false;
      const { from, to, empty } = state.selection;
      if (empty) return false;

      const markType: MarkType = textColorSchema.type(ctx);

      if (color === null || color === undefined) {
        dispatch(state.tr.removeMark(from, to, markType));
      } else {
        dispatch(state.tr.addMark(from, to, markType.create({ color })));
      }
      return true;
    }
);

export const toggleTextColorCommand = $command(
  'ToggleTextColor',
  (ctx: Ctx) =>
    (color?: string) =>
    (state, dispatch) => {
      const markType: MarkType = textColorSchema.type(ctx);
      return toggleMark(markType, { color })(state, dispatch);
    }
);
