// The choice index maps to the known cause (0) or to one of two decoys
// in the generated scenario. Label the hypotheses without giving away the answer.
const optionsByService = {
    "payments-consumer": [
        "A new schema breaks message decoding",
        "The checkout release rejects payments",
        "A broker election stalls the queue",
    ],
    "orders-api": [
        "Retries hold on to database connections",
        "A read replica falls behind",
        "An edge cache starts missing orders",
    ],
    "revenue-etl": [
        "Historical runs crowd out scheduled jobs",
        "The warehouse queue blocks the pipeline",
        "A data model warning stops the run",
    ],
    "session-cache": [
        "Oversized keys force sessions out of cache",
        "A mobile release overloads login",
        "Slow TLS handshakes expire sessions",
    ],
};
function startChallenge() {
    const el = (id) => document.getElementById(id);
    const cases = el("cases"),
        answers = el("answers"),
        trail = el("trail");
    const choices = new Map();
    let index = 0,
        orders;
    function restart() {
        choices.clear();
        orders = state.scenarios.map(() => {
            const order = [0, 1, 2];
            for (let j = 2; j > 0; j--) {
                const k = Math.floor(Math.random() * (j + 1));
                [order[j], order[k]] = [order[k], order[j]];
            }
            return order;
        });
        openCase(0);
    }
    function openCase(i) {
        index = i;
        const item = state.scenarios[i],
            d = item.definition;
        cases.replaceChildren();
        state.scenarios.forEach(({ definition }, j) => {
            const b = document.createElement("button");
            b.textContent =
                definition.service +
                (choices.has(j) ? (choices.get(j) === 0 ? " ✓" : " ×") : "");
            b.setAttribute("aria-pressed", String(index === j));
            b.onclick = () => {
                openCase(j);
                cases.children[j].focus({ preventScroll: true });
            };
            cases.append(b);
        });
        el("record").textContent =
            [...choices.values()].filter((a) => a === 0).length +
            " correct · " +
            choices.size +
            " / " +
            state.scenarios.length +
            " tried";
        el("tag").textContent = d.severity + "   /   " + d.service;
        el("impact").textContent = d.impact;
        el("download").href = "data/" + item.manifest.incident_id + ".json";
        const events = item.logs
            .filter((row) => row.evidence || row.service === "change-feed")
            .filter((row) => row.service !== "pagerduty");
        trail.replaceChildren();
        for (const row of events) {
            const line = document.createElement("div");
            const time = document.createElement("time");
            time.textContent = compactTime(row.timestamp);
            line.append(time, document.createTextNode(row.message));
            trail.append(line);
        }
        const signals = el("signals").querySelector("div");
        signals.replaceChildren();
        for (const name of new Set(item.metrics.map((row) => row.metric))) {
            const rows = item.metrics.filter((row) => row.metric === name);
            const line = document.createElement("p");
            const change = document.createElement("b");
            change.textContent =
                rows[0].value + " → " + rows.at(-1).value + " " + rows[0].unit;
            line.append(
                document.createTextNode(name.replaceAll("_", " ")),
                change,
            );
            signals.append(line);
        }
        answers.replaceChildren();
        const selected = choices.get(i);
        const done = selected !== undefined;
        for (const slot of orders[i]) {
            const b = document.createElement("button");
            b.textContent = optionsByService[d.service][slot];
            b.disabled = done;
            if (done && slot === 0) {
                b.className = "correct";
                b.textContent = "✓ " + b.textContent;
            } else if (done && slot === selected) {
                b.className = "wrong";
                b.textContent = "× " + b.textContent;
            }
            b.onclick = () => {
                choices.set(i, slot);
                openCase(i);
                el("feedback").focus({ preventScroll: true });
                el("feedback").scrollIntoView({ block: "nearest" });
            };
            answers.append(b);
        }
        const feedback = el("feedback");
        feedback.replaceChildren();
        if (done) {
            const title = document.createElement("strong");
            title.textContent = selected === 0 ? "Correct. " : "False lead. ";
            feedback.append(
                title,
                document.createTextNode(
                    (selected === 0
                        ? ""
                        : d.red_herrings[selected - 1].reason + " ") +
                        d.root_cause,
                ),
            );
        }
        el("next").hidden = !done;
        el("next").textContent =
            choices.size === state.scenarios.length
                ? "Play again ↻"
                : "Next case →";
        el("game").hidden = false;
    }
    el("next").onclick = () => {
        const j = state.scenarios.findIndex((_, i) => !choices.has(i));
        if (j === -1) restart();
        else openCase(j);
        cases.children[index].focus({ preventScroll: true });
        cases.scrollIntoView({ block: "start" });
    };
    el("restart").onclick = restart;
    el("grade").onclick = () => {
        if (index !== state.activeIndex) selectScenario(index);
    };
    el("game-note").textContent =
        "Testing an agent? Give it the evidence JSON, then paste its diagnosis into “Score a report”.";
    restart();
}
