// Splits the measured blocks of a printed document into pages.

export interface MeasuredBlock {
  height: number;
  /** Stays on the same page as the block after it (section titles, table heads). */
  keepWithNext?: boolean;
  /** Starts a new page (unless it is the first block). */
  breakBefore?: boolean;
  /** Height of the table head repeated above this block when it starts a page. */
  headHeight?: number;
}

export interface PageLimits {
  /** Free height for blocks on page 1 and on the later pages (their header is shorter). */
  first: number;
  rest: number;
  /** Signature area under the last block; always on the last page. */
  closing: number;
}

/** Block indexes per page, in order. There is always at least one page. */
export function paginate(blocks: MeasuredBlock[], limits: PageLimits): number[][] {
  const pages: number[][] = [[]];
  let used = 0;
  const free = () => (pages.length === 1 ? limits.first : limits.rest);
  const place = (index: number) => {
    const page = pages[pages.length - 1];
    if (page.length === 0) used += blocks[index].headHeight ?? 0;
    page.push(index);
    used += blocks[index].height;
  };
  /** Starts a page, taking along the last `min` blocks and any titles left alone above them. */
  const breakPage = (min: number) => {
    const page = pages[pages.length - 1];
    const moved: number[] = [];
    while (page.length > 1 && (moved.length < min || blocks[page[page.length - 1]].keepWithNext)) moved.unshift(page.pop()!);
    pages.push([]);
    used = 0;
    moved.forEach(place);
  };

  blocks.forEach((block, index) => {
    const page = pages[pages.length - 1];
    if (page.length > 0 && (block.breakBefore || used + block.height > free())) breakPage(0);
    place(index);
  });
  // The signature never stands alone on a page: the last block moves with it.
  if (used + limits.closing > free() && blocks.length > 0) breakPage(1);
  return pages;
}
