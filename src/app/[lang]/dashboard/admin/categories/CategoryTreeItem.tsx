"use client";

import type { Category } from "@/redux/fetchers/category/categoryApi";
import type { CategoryNode } from "@/lib/categoryTree";
import { ChevronRight, Layers, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Dict } from "@/lib/i18n";

/** Everything a tree row needs from the page; one object passed down the recursion. */
export interface CategoryTreeContext {
  /** While searching: ids to keep (matches plus ancestors); null = no search. */
  visibleIds: Set<number> | null;
  expanded: Set<number>;
  updating: boolean;
  t: Dict;
  onToggleExpand: (id: number) => void;
  onToggleActive: (c: Category) => void;
  onAddChild: (parentId: number) => void;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
}

/** One category row plus its (expanded) children. */
export default function CategoryTreeItem({
  node: n,
  ctx,
}: {
  node: CategoryNode;
  ctx: CategoryTreeContext;
}) {
  const { visibleIds, expanded, updating, t } = ctx;
  if (visibleIds && !visibleIds.has(n.id)) return null;
  const hasKids = n.children.length > 0;
  const isOpen = visibleIds ? true : expanded.has(n.id);
  return (
    <li className="ctree__item">
      <div className={`ctree__row${n.isActive ? "" : " is-off"}`}>
        <button
          type="button"
          className={`ctree__chev${hasKids ? "" : " is-leaf"}${isOpen ? " is-open" : ""}`}
          onClick={() => hasKids && ctx.onToggleExpand(n.id)}
          aria-label={isOpen ? "Collapse" : "Expand"}
          aria-expanded={hasKids ? isOpen : undefined}
          tabIndex={hasKids ? 0 : -1}
        >
          <ChevronRight size={16} />
        </button>
        {n.imageUrl ? (
          <img src={n.imageUrl} alt="" className="ctree__thumb" />
        ) : (
          <div className="ctree__thumb ctree__thumb--empty" aria-hidden="true">
            <Layers size={14} />
          </div>
        )}
        <div className="ctree__main">
          <span className="ctree__name">{n.nameEN}</span>
          <span className="ctree__sub">
            {[n.nameAZ, n.nameRU].filter(Boolean).join(" · ")}
            {hasKids && <span className="ctree__count"> · {n.children.length} sub</span>}
          </span>
        </div>
        <code className="dash-code ctree__slug">{n.slug}</code>
        <span className="ctree__order" title="Display order">
          #{n.order}
        </span>
        <button
          type="button"
          className={`status-badge ${n.isActive ? "status-badge--ok" : "status-badge--off"}`}
          style={{ cursor: "pointer", border: 0 }}
          onClick={() => ctx.onToggleActive(n)}
          disabled={updating}
          title="Click to toggle"
        >
          {n.isActive ? "Active" : "Off"}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="ctree__menu" aria-label={`Actions for ${n.nameEN}`}>
              <MoreHorizontal size={18} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => ctx.onAddChild(n.id)}>
              Add subcategory
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => ctx.onEdit(n)}>
              {t.dash.edit ?? "Edit"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => ctx.onDelete(n)}>
              {t.dash.delete ?? "Delete"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {hasKids && isOpen && (
        <ul className="ctree__children">
          {n.children.map((c) => (
            <CategoryTreeItem key={c.id} node={c} ctx={ctx} />
          ))}
        </ul>
      )}
    </li>
  );
}
