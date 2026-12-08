"use client";
// Edit test items, then switch to the Answer Key tab to check answers and the TOS.
import { useState } from "react";
import { BLOOM_LEVELS, DIFFICULTIES, questionTypeLabel } from "@/lib/options";
import {
  LETTERS,
  ROMAN,
  answerKeyText,
  blankQuestion,
  competencyList,
  competencyOf,
  itemList,
  numberedItems,
  tableOfSpecifications,
  tosSubtitle,
} from "@/lib/assessment";
import { SmallSelect, TextField, edit, move } from "./fields";

export default function AssessmentEditor({ content, input = {}, onChange }) {
  const [tab, setTab] = useState("items");
  const competencies = competencyList(input);
  const competencyLabels = competencies.map((_, i) => `Competency ${i + 1}`);
  const change = (mutate) => edit(content, onChange, mutate);
  const numbers = numberedItems(content);
  const numberOf = (s, q) => numbers.find((n) => n.sectionIndex === s && n.questionIndex === q)?.number;

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {[["items", "Test items"], ["key", "Answer key & TOS"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`rounded-[4px] px-4 py-1.5 text-sm font-semibold ${tab === id ? "bg-pisara text-white" : "bg-white text-tinta/70"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "items" ? (
        <>
          <TextField label="Test title" rows={1} value={content.title} onChange={(v) => change((c) => { c.title = v; })} />

          {content.sections.map((section, s) => (
            <section key={s} className="card space-y-4">
              <h3 className="font-display text-lg font-semibold">
                Test {ROMAN[s]}. {questionTypeLabel(section.type)}
              </h3>
              <TextField label="Directions" value={section.instructions}
                onChange={(v) => change((c) => { c.sections[s].instructions = v; })} />

              {section.questions.map((q, i) => (
                <div key={i} className="rounded-md border border-tinta/10 bg-papel p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-bold text-pisara">Item {numberOf(s, i)}</span>
                    <div className="flex gap-1">
                      <button className="btn-ghost" onClick={() => change((c) => move(c.sections[s].questions, i, i - 1))}>↑</button>
                      <button className="btn-ghost" onClick={() => change((c) => move(c.sections[s].questions, i, i + 1))}>↓</button>
                      <button className="btn-ghost text-gumamela" onClick={() => change((c) => { c.sections[s].questions.splice(i, 1); })}>Delete</button>
                    </div>
                  </div>

                  <TextField value={q.question} onChange={(v) => change((c) => { c.sections[s].questions[i].question = v; })} />

                  {section.type === "multiple_choice" ? (
                    <div className="mt-3 grid gap-2 md:grid-cols-2">
                      {q.choices.map((choice, k) => (
                        <label key={k} className="flex items-center gap-2">
                          <input type="radio" className="accent-pisara" name={`answer-${s}-${i}`}
                            checked={q.answer.trim().toUpperCase() === LETTERS[k]}
                            onChange={() => change((c) => { c.sections[s].questions[i].answer = LETTERS[k]; })} />
                          <span className="w-4 text-sm font-semibold">{LETTERS[k]}.</span>
                          <input className="input py-1.5" value={choice}
                            onChange={(e) => change((c) => { c.sections[s].questions[i].choices[k] = e.target.value; })} />
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3">
                      <TextField label={section.type === "essay" ? "Key points for checking" : "Correct answer"} rows={1}
                        value={q.answer} onChange={(v) => change((c) => { c.sections[s].questions[i].answer = v; })} />
                    </div>
                  )}

                  <div className={`mt-3 grid gap-2 ${competencies.length > 1 ? "md:grid-cols-[1fr_auto_auto_auto]" : "md:grid-cols-[1fr_auto_auto]"}`}>
                    <input className="input py-1.5 text-xs" placeholder="Why this answer is correct" value={q.explanation}
                      onChange={(e) => change((c) => { c.sections[s].questions[i].explanation = e.target.value; })} />
                    {competencies.length > 1 && (
                      <SmallSelect value={competencyLabels[competencyOf(q, competencies.length) - 1]} options={competencyLabels}
                        onChange={(v) => change((c) => { c.sections[s].questions[i].competencyNumber = competencyLabels.indexOf(v) + 1; })} />
                    )}
                    <SmallSelect value={q.bloomLevel} options={BLOOM_LEVELS}
                      onChange={(v) => change((c) => { c.sections[s].questions[i].bloomLevel = v; })} />
                    <SmallSelect value={q.difficulty} options={DIFFICULTIES}
                      onChange={(v) => change((c) => { c.sections[s].questions[i].difficulty = v; })} />
                  </div>
                </div>
              ))}

              <button className="btn-secondary" onClick={() => change((c) => {
                const last = c.sections[s].questions.at(-1);
                c.sections[s].questions.push(blankQuestion(section.type, last ? competencyOf(last, competencies.length) : 1));
              })}>
                + Add item
              </button>
            </section>
          ))}
        </>
      ) : (
        <AnswerKey content={content} input={input} />
      )}
    </div>
  );
}

function AnswerKey({ content, input }) {
  const items = numberedItems(content);
  const tos = tableOfSpecifications(content, input);
  const cell = "border border-tinta/40 px-2 py-2 text-center align-middle";
  return (
    <div className="space-y-5">
      <div className="card overflow-x-auto">
        <h3 className="mb-3 font-semibold">Answer key</h3>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-tinta/50">
            <tr><th className="py-2 pr-3">No.</th><th className="pr-3">Answer</th><th className="pr-3">Level</th><th>Explanation</th></tr>
          </thead>
          <tbody className="divide-y divide-tinta/10">
            {items.map(({ number, section, question }) => (
              <tr key={number}>
                <td className="py-2 pr-3 font-semibold">{number}</td>
                <td className="pr-3">{answerKeyText(section, question)}</td>
                <td className="pr-3 text-xs">{question.bloomLevel} · {question.difficulty}</td>
                <td className="text-xs text-tinta/70">{question.explanation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto">
        <h3 className="text-center font-display text-lg font-semibold">Table of Specifications (TOS)</h3>
        <p className="mb-4 text-center text-xs font-semibold">{tosSubtitle(content, input)}</p>
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead className="text-xs">
            <tr>
              <th className={`${cell} text-left`}>Learning Competencies</th>
              <th className={cell}>Weight (%)</th>
              <th className={cell}>No. of Items</th>
              {tos.headers.map((h) => (
                <th key={h.label} className={cell}>{h.label}<br />({h.target})</th>
              ))}
              <th className={cell}>Item Placement</th>
            </tr>
          </thead>
          <tbody>
            {tos.rows.map((row) => (
              <tr key={row.number}>
                <td className={`${cell} text-left`}>{row.number}. {row.competency}</td>
                <td className={cell}>{row.weight}</td>
                <td className={`${cell} font-semibold`}>{row.count}</td>
                {row.groups.map((numbers, g) => (
                  <td key={g} className={cell}>
                    {numbers.length ? (<>{numbers.length}<br /><span className="text-xs text-tinta/60">{itemList(numbers)}</span></>) : "—"}
                  </td>
                ))}
                <td className={`${cell} font-semibold`}>{row.placement || "—"}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className={cell}>TOTAL</td>
              <td className={cell}>100%</td>
              <td className={cell}>{tos.total}</td>
              {tos.totals.map((t, g) => (
                <td key={g} className={cell}>{t.count} {t.count === 1 ? "item" : "items"}<br />({t.percent})</td>
              ))}
              <td className={cell}>{tos.placement || "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
