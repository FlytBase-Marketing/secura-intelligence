"use client";

import Link from "next/link";
import { SOCIAL_WORDS as W } from "@/shared/ui/words";
import { todoItems, type TodoGroup } from "../rules/slots";
import type { SocialBoardData, SocialPillarView } from "../server/types";
import { VIEW_HREF, colorClass, cx, dayLabel } from "./common";
import s from "./social.module.css";

const heading = (g: TodoGroup) => {
  if (g.when === "overdue" || !g.date) return W.todo.overdue;
  if (g.when === "later") return dayLabel(g.date);
  return `${W.todo[g.when]}, ${dayLabel(g.date)}`;
};

/** To do (S-local-128): the creatives to make for the next 7 days, soonest first. */
export function TodoList({
  data,
  pillarById,
  onOpen,
}: {
  data: SocialBoardData;
  pillarById: Map<string, SocialPillarView>;
  onOpen: (id: string) => void;
}) {
  const groups = todoItems(data.slots, data.posts, data.today);
  const ideas = (pillarId: string) =>
    data.posts.filter(
      (p) => p.pillarId === pillarId && p.stage === "idea" && !p.postDate,
    ).length;
  return (
    <section aria-labelledby="social-todo" className={s.todo}>
      <h2 id="social-todo" className={s.sectionTitle}>
        {W.todo.title}
      </h2>
      {groups.length === 0 ? <p className={s.note}>{W.todo.empty}</p> : null}
      <div className={s.todoGroups}>
        {groups.map((g) => (
          <div key={g.date ?? g.when} className={s.todoGroup}>
            <h3 className={cx(s.todoWhen, g.when === "overdue" && s.todoLate)}>
              {heading(g)}
            </h3>
            <ul className={s.todoItems}>
              {g.items.map((i) => {
                const pillar = pillarById.get(i.pillarId);
                return (
                  <li
                    key={i.key}
                    className={cx(
                      s.todoItem,
                      pillar && colorClass(pillar.color),
                    )}
                  >
                    <span className={s.dot} aria-hidden="true" />
                    <span className={s.todoText}>
                      {i.post ? (
                        <button
                          type="button"
                          className={s.todoTitle}
                          onClick={() => onOpen(i.post?.id ?? "")}
                          aria-haspopup="dialog"
                        >
                          {i.post.title}
                        </button>
                      ) : (
                        <span className={s.todoName}>{pillar?.name}</span>
                      )}
                      <span className={s.todoMeta}>
                        {i.post
                          ? `${pillar?.name}, ${W.todo.creativeNeeded}`
                          : `${W.todo.creativeNeeded}, ${W.todo.ideas(ideas(i.pillarId))}`}
                      </span>
                    </span>
                    {i.post ? null : (
                      <Link
                        href={`${VIEW_HREF.pillars}#pillar-${i.pillarId}`}
                        className={s.todoLink}
                        aria-label={`${W.todo.showIdeas}: ${pillar?.name}`}
                      >
                        {W.todo.showIdeas}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
