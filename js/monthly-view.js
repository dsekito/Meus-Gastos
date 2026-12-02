// Markup of the monthly statement (Mensal). Pure string builders over the
// result of MGDomain.monthlyCashFlow; the caller supplies `money`.
(function attachMonthlyView(global) {
  const MODES = { "": "realizados e previstos", paid: "realizados", pending: "em aberto" };
  const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const monthName = (month, options) => new Date(`${month}-01T12:00`).toLocaleDateString("pt-BR", options);
  const centsDifference = (current, previous) => (Math.round(current * 100) - Math.round(previous * 100)) / 100;

  // Each month is compared with the one before it; January with December of
  // the previous year (`previousDecember`, null when there is none).
  function comparisons(summary, previousDecember) {
    return summary.months.map((month, index) => {
      const previous = index ? summary.months[index - 1] : previousDecember;
      if (!previous) return null;
      return {
        previous,
        difference: {
          income: centsDifference(month.income, previous.income),
          expense: centsDifference(month.expense, previous.expense),
          balance: centsDifference(month.balance, previous.balance),
        },
      };
    });
  }

  function annualMarkup(summary, { money }) {
    return [["Entradas no ano", summary.totals.income, "income"], ["Saídas no ano", summary.totals.expense, "expense"], ["Saldo do ano", summary.totals.balance, "balance"]]
      .map(([label, value, kind]) => `<article class="monthly-total ${kind}"><span>${label}</span><strong data-negative="${value < 0}">${money(value)}</strong></article>`)
      .join("");
  }

  function statusText(summary) {
    const { count } = summary.totals;
    return `${summary.year} · ${plural(count, "lançamento")} ${MODES[summary.status]}.${count ? "" : " Nenhum lançamento neste ano com a situação selecionada."}`;
  }

  // One compact row per month: the whole row opens that month's records.
  // Labels the eye gets from the column header are spelled out for screen
  // readers, together with the comparison with the previous month.
  function monthsMarkup(summary, previousDecember, { money }) {
    const mode = MODES[summary.status];
    const delta = value => `${value > 0 ? "+" : value < 0 ? "−" : ""}${money(Math.abs(value))}`;
    const hidden = text => `<span class="visually-hidden">${text}</span>`;
    const compared = comparisons(summary, previousDecember);
    const head = `<div class="monthly-row-head" aria-hidden="true"><span>Mês</span><span>Entradas / saídas</span><span>Saldo / acumulado</span></div>`;
    return head + summary.months.map((month, index) => {
      const name = monthName(month.month, { month: "long" });
      const comparison = compared[index];
      const titleId = `cashFlowMonth-${month.month}`;
      const comparisonText = comparison
        ? hidden(`. Comparação com ${monthName(comparison.previous.month, { month: "long", year: "numeric" })}: entradas ${delta(comparison.difference.income)}, saídas ${delta(comparison.difference.expense)}, saldo ${delta(comparison.difference.balance)}`)
        : "";
      return `<article class="monthly-cash-flow-card monthly-row" aria-labelledby="${titleId}" data-cash-flow-month="${month.month}" data-empty="${!month.count}">
            <button type="button" data-open-cash-flow-month="${month.month}" ${month.count ? "" : "disabled"}>
              <span class="monthly-row-name"><strong id="${titleId}">${name}</strong><small>${month.count ? plural(month.count, "lançamento") : "Sem lançamentos"}</small></span>
              <span class="monthly-row-flow">${hidden("Entradas ")}<span class="monthly-income">+ ${money(month.income)}</span>${hidden(", saídas ")}<span>− ${money(month.expense)}</span></span>
              <span class="monthly-row-net">${hidden(", saldo do mês ")}<strong data-negative="${month.balance < 0}">${money(month.balance)}</strong>${hidden(", acumulado no ano ")}<small data-negative="${month.accumulated < 0}">${money(month.accumulated)}</small></span>
              ${comparisonText}${hidden(`. Ver lançamentos de ${name} de ${summary.year}, ${mode}`)}
            </button>
          </article>`;
    }).join("");
  }

  // Twelve bars of the monthly balance around a zero line. Decorative: the
  // rows below carry the same numbers as text.
  function chartMarkup(summary) {
    const width = 336, height = 96, top = 6, bottom = 18, gap = 6;
    const max = Math.max(1, ...summary.months.map(month => Math.abs(month.balance)));
    const hasNegative = summary.months.some(month => month.balance < 0);
    const zero = hasNegative ? top + (height - top - bottom) / 2 : height - bottom;
    const scale = (zero - top) / max;
    const slot = width / 12, bar = slot - gap;
    const bars = summary.months.map((month, index) => {
      const x = index * slot + gap / 2;
      const size = Math.max(month.balance ? 2 : 0, Math.abs(month.balance) * scale);
      const y = month.balance < 0 ? zero : zero - size;
      const label = monthName(month.month, { month: "narrow" });
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bar.toFixed(1)}" height="${size.toFixed(1)}" rx="2" data-negative="${month.balance < 0}"/>`
        + `<text x="${(x + bar / 2).toFixed(1)}" y="${height - 4}">${label}</text>`;
    }).join("");
    return `<svg viewBox="0 0 ${width} ${height}" role="presentation" focusable="false"><line x1="0" x2="${width}" y1="${zero}" y2="${zero}"/>${bars}</svg>`;
  }

  function yearOptions(years, selected) {
    return [...years].sort((a, b) => b - a)
      .map(year => `<option value="${year}" ${year === selected ? "selected" : ""}>${year}</option>`).join("");
  }

  global.MGMonthlyView = { comparisons, annualMarkup, statusText, monthsMarkup, chartMarkup, yearOptions };
})(window);
