import { $markAttr, $markSchema, $command } from '@milkdown/utils';
import { toggleMark } from '@milkdown/prose/commands';
import type { Ctx } from '@milkdown/ctx';
import type { MarkType } from '@milkdown/prose/model';

export const backgroundColorAttr = $markAttr('backgroundColor');

export const backgroundColorSchema = $markSchema('backgroundColor', (ctx) => ({
  attrs: {
    color: {
      default: null,
    },
  },
  parseDOM: [
    {
      tag: 'span[data-bg-color]',
      getAttrs: (dom) => ({
        color: (dom as HTMLElement).getAttribute('data-bg-color'),
      }),
    },
    {
      style: 'background-color',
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
      'data-bg-color': mark.attrs.color,
      style: `background-color: ${mark.attrs.color}`,
      ...ctx.get(backgroundColorAttr.key)(mark),
    },
  ],
  parseMarkdown: {
    match: () => false,
    runner: () => {
      // HTML parsing is handled by commonmark
    },
  },
  toMarkdown: {
    match: (mark) => mark.type.name === 'backgroundColor',
    runner: (state, mark, _node) => {
      const color = mark.attrs.color;
      if (color) {
        state.withMark(mark, 'html', `<span style="background-color: ${color}">`);
      }
    },
  },
}));

export const setBackgroundColorCommand = $command(
  'SetBackgroundColor',
  (ctx: Ctx) =>
    (color?: string | null) =>
    (state, dispatch) => {
      if (!dispatch) return false;
      const { from, to, empty } = state.selection;
      if (empty) return false;

      const markType: MarkType = backgroundColorSchema.type(ctx);

      if (color === null || color === undefined) {
        dispatch(state.tr.removeMark(from, to, markType));
      } else {
        dispatch(state.tr.addMark(from, to, markType.create({ color })));
      }
      return true;
    }
);

export const toggleBackgroundColorCommand = $command(
  'ToggleBackgroundColor',
  (ctx: Ctx) =>
    (color?: string) =>
    (state, dispatch) => {
      const markType: MarkType = backgroundColorSchema.type(ctx);
      return toggleMark(markType, { color })(state, dispatch);
    }
);
