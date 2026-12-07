"use client";
// Edit test items, then switch to the Answer Key tab to check answers and the TOS.
import { useState } from "react";
import { BLOOM_LEVELS, DIFFICULTIES, questionTypeLabel } from "@/lib/options";
import {
  LETTERS,
  ROMAN,
  answerKeyText,
  blankQuestion,
  numberedItems,
  tableOfSpecifications,
} from "@/lib/assessment";
import { SmallSelect, TextField, edit, move } from "./fields";

export default function AssessmentEditor({ content, onChange }) {
  const [tab, setTab] = useState("items");
  const change = (mutate) => edit(content, onChange, mutate);
  const numbers = numberedItems(content);
  const numberOf = (s, q) => numbers.find((n) => n.sectionIndex === s && n.questionIndex === q)?.number;

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {[["items", "Test items"], ["key", "Answer key & TOS"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === id ? "bg-pisara text-white" : "bg-white text-tinta/70"}`}>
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
                <div key={i} className="rounded-xl border border-tinta/10 bg-papel p-4">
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

                  <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_auto]">
                    <input className="input py-1.5 text-xs" placeholder="Why this answer is correct" value={q.explanation}
                      onChange={(e) => change((c) => { c.sections[s].questions[i].explanation = e.target.value; })} />
                    <SmallSelect value={q.bloomLevel} options={BLOOM_LEVELS}
                      onChange={(v) => change((c) => { c.sections[s].questions[i].bloomLevel = v; })} />
                    <SmallSelect value={q.difficulty} options={DIFFICULTIES}
                      onChange={(v) => change((c) => { c.sections[s].questions[i].difficulty = v; })} />
                  </div>
                </div>
              ))}

              <button className="btn-secondary" onClick={() => change((c) => { c.sections[s].questions.push(blankQuestion(section.type)); })}>
                + Add item
              </button>
            </section>
          ))}
        </>
      ) : (
        <AnswerKey content={content} />
      )}
    </div>
  );
}

function AnswerKey({ content }) {
  const items = numberedItems(content);
  const tos = tableOfSpecifications(content);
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

      <div className="card">
        <h3 className="mb-3 font-semibold">Table of Specifications (by Bloom&apos;s level)</h3>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-tinta/50">
            <tr><th className="py-2">Level</th><th>Item numbers</th><th>No. of items</th><th>%</th></tr>
          </thead>
          <tbody className="divide-y divide-tinta/10">
            {tos.rows.map((row) => (
              <tr key={row.level}>
                <td className="py-2">{row.level}</td>
                <td>{row.numbers.join(", ")}</td>
                <td>{row.count}</td>
                <td>{row.percent}%</td>
              </tr>
            ))}
            <tr className="font-semibold"><td className="py-2">Total</td><td /><td>{tos.total}</td><td>100%</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
