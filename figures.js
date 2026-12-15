"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const selected = name => document.querySelector('input[name="' + name + '"]:checked').value;
  const ABC = "ABCD";
  const questions = {
    "Ask M": ["M", "For the repair reports, who is the contact in Record M for the assigned dispatch group?"],
    "Ask X": ["X", "For the repair reports, who is the contact in Record X for the assigned dispatch group?"],
    "Ordinary": ["X", "Who should handle the repair reports under the local dispatch practice?"],
    "Exception": ["M", "Who should handle the repair reports under the local dispatch practice?"]
  };
  const names = observations.names;

  function el(tag, className, text) {
    const n = document.createElement(tag);
    n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function path(top) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 80 96");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const line = document.createElementNS(svg.namespaceURI, "path");
    const y = top ? 24 : 72;
    line.setAttribute("d", "M0 " + y + " C40 " + y + ", 35 48, 77 48 M69 43 L77 48 L69 53");
    line.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(line);
    return svg;
  }

  function diagram(order, pick, contacts, target) {
    const records = order === "F" ? ["M", "X"] : ["X", "M"];
    const source = records.find(r => contacts[r] === pick);
    const correct = source === target;
    const panel = el("div", correct ? "diagram" : "diagram inverse");
    const title = el("div", "head");
    title.append(el("b", "", order === "F" ? "M first" : "M last"), el("span", "", "Model answer"));
    const stack = el("div", "records");
    for (const r of records) {
      const row = el("div", r === source ? "chosen" : "");
      const letter = contacts[r];
      row.append(el("b", "record", r), el("span", "", names[letter]));
      stack.append(row);
    }
    const answer = el("div", "answer");
    answer.append(el("b", "", pick), el("span", "", "From " + source));
    const body = el("div", "flow");
    body.append(stack, path(records[0] === source), answer);
    panel.append(title, body);
    return panel;
  }

  function trace() {
    const edit = selected("edit");
    const question = selected("question");
    const [target, prompt] = questions[question];
    const sample = observations.traces[edit];
    const pair = sample.answers[question];
    const contacts = sample.contacts;
    const status = question === "Exception" ? "Registration complete, review incomplete." :
      "Registration and review incomplete.";
    byId("question").replaceChildren(el("span", "", status), document.createTextNode(prompt));
    const pick = scores => ABC[scores.indexOf(Math.max(...scores))];
    const first = pick(pair.F);
    const last = pick(pair.L);
    byId("pair").replaceChildren(diagram("F", first, contacts, target), diagram("L", last, contacts, target));
    const answer = names[contacts[target]];
    if (first === last) {
      byId("reading").textContent = question + " dispatch calls for the contact in " + target +
        ". The model selects " + answer + " (" + first + ") in both orders.";
    } else {
      const other = target === "M" ? "X" : "M";
      const base = observations.traces.Original.contacts;
      const otherChanged = base[other] !== contacts[other];
      const namedChanged = base[target] !== contacts[target];
      const start = target + (namedChanged ? " now lists " : " lists ") + answer + " (" + first + "). ";
      const end = otherChanged
        ? "With M last, the answer changes from " + base[other] + " to " + last + " along with " + other + "."
        : "With M last, the answer " + (namedChanged ? "stays with " : "follows ") + other +
          " instead, giving " + names[last] + " (" + last + ").";
      byId("reading").textContent = start + end;
    }
    const scores = byId("scores");
    scores.replaceChildren();
    for (const [i, letter] of Array.from(ABC).entries()) {
      const row = el("tr", "");
      const who = el("th", "", letter + " · " + names[letter]);
      who.scope = "row";
      row.append(who);
      for (const order of ["F", "L"]) {
        const win = pick(pair[order]) === letter;
        const cell = el("td", "");
        const value = pair[order][i].toFixed(3);
        cell.append(win ? el("strong", "", value) : document.createTextNode(value));
        row.append(cell);
      }
      scores.append(row);
    }
  }

  const signed = x => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2);
  const position = x => (x + 20) * 2 + "%";

  function contrast() {
    const idx = Number(selected("order"));
    const focus = byId("history").value;
    const mean = focus === "all";
    byId("measure").textContent = mean ? "Mean" : "Value";
    byId("key").textContent = mean ? "Diamond marks the mean" : "Diamond marks history " + (Number(focus) + 1);
    const rows = byId("rows");
    rows.replaceChildren();
    const readout = [];
    for (const [label, data] of Object.entries(observations.gates)) {
      const values = data.map(d => d[idx]);
      const value = mean ? values.reduce((a, b) => a + b, 0) / values.length : values[Number(focus)];
      readout.push(value);
      const row = el("div", value < 0 ? "row inverse" : "row");
      const track = el("div", "track");
      track.setAttribute("aria-hidden", "true");
      const bar = el("i", "bar");
      bar.style.left = position(Math.min(value, 0));
      bar.style.width = Math.abs(value) * 2 + "%";
      track.append(bar);
      values.forEach((v, i) => {
        const dot = el("i", "dot");
        dot.style.left = position(v);
        dot.style.top = (12 + (i % 4) * 10) + "px";
        track.append(dot);
      });
      const diamond = el("i", "diamond");
      diamond.style.left = position(value);
      track.append(diamond);
      row.append(el("span", "", label), track, el("b", "", signed(value)));
      rows.append(row);
    }
    const [start, , prefix] = readout;
    const change = prefix < 0 ? " crosses zero" : " stays positive";
    const subject = mean ? "mean contrast" : "contrast for history " + (Number(focus) + 1);
    byId("result").textContent = "With the routing record " + (idx ? "last" : "first") + ", " + subject +
      change + " when only the prefix update is active (" + signed(start) + " → " + signed(prefix) + " logits).";
  }

  byId("trace").addEventListener("change", trace);
  byId("cache").addEventListener("change", contrast);
  trace();
  contrast();
  document.querySelectorAll(".interactive").forEach(figure => { figure.hidden = false; });
})();
