/**
 * SpendScope – Numerical Differentiation Engine
 * Computes Forward, Backward, Central, and Second Derivative
 * on daily cumulative expense data f(x) with step size h = 1 day.
 */

/**
 * Builds a continuous daily series from Day 1 to the last transaction day
 * of the given month (so h = 1 day is uniform).
 * @param {Array} transactions
 * @param {string} monthKey - YYYY-MM
 * @returns {Array<{day: number, dateLabel: string, daily: number, cumulative: number}>}
 */
function buildDailySeries(transactions, monthKey) {
  const monthTx = transactions.filter((t) => t.date && t.date.startsWith(monthKey));
  if (monthTx.length === 0) return [];

  const dailyMap = {};
  let maxDay = 1;

  monthTx.forEach((tx) => {
    const day = parseInt(tx.date.slice(8, 10), 10);
    if (!Number.isNaN(day)) {
      dailyMap[day] = (dailyMap[day] || 0) + Number(tx.amount);
      if (day > maxDay) maxDay = day;
    }
  });

  const series = [];
  let runningTotal = 0;
  for (let d = 1; d <= maxDay; d++) {
    const daily = dailyMap[d] || 0;
    runningTotal += daily;
    series.push({
      day: d,
      dateLabel: `Day ${d}`,
      daily,
      cumulative: runningTotal
    });
  }
  return series;
}

/**
 * Computes all four numerical differentiation methods at a given index in the series.
 * Step size h = 1 day.
 * @param {Array} series
 * @param {number} idx
 */
function computeDerivativesAt(series, idx) {
  const h = 1;
  const n = series.length;
  if (n === 0 || idx < 0 || idx >= n) {
    return null;
  }

  const curr = series[idx];
  const prev = idx - 1 >= 0 ? series[idx - 1] : null;
  const next = idx + 1 < n ? series[idx + 1] : null;

  // A. Forward Difference: f'(x) ≈ [f(x+h) - f(x)] / h
  const forward = next
    ? {
        available: true,
        formula: "f'(x) ≈ [f(x + h) - f(x)] / h",
        steps: [
          `f(${curr.day}) = ${curr.cumulative.toLocaleString('en-IN')}, f(${next.day}) = ${next.cumulative.toLocaleString('en-IN')}, h = ${h}`,
          `f'(${curr.day}) ≈ (${next.cumulative} - ${curr.cumulative}) / ${h}`,
          `f'(${curr.day}) ≈ ${(next.cumulative - curr.cumulative).toFixed(2)} / ${h}`
        ],
        value: (next.cumulative - curr.cumulative) / h,
        unit: 'Rs./day',
        explanation: `Looking ahead to Day ${next.day}, your cumulative spending is increasing at a rate of Rs. ${((next.cumulative - curr.cumulative) / h).toLocaleString('en-IN')} per day.`
      }
    : {
        available: false,
        formula: "f'(x) ≈ [f(x + h) - f(x)] / h",
        reason: `Forward difference requires Day ${curr.day + 1} data, which is not available yet.`
      };

  // B. Backward Difference: f'(x) ≈ [f(x) - f(x-h)] / h
  const backward = prev
    ? {
        available: true,
        formula: "f'(x) ≈ [f(x) - f(x - h)] / h",
        steps: [
          `f(${curr.day}) = ${curr.cumulative.toLocaleString('en-IN')}, f(${prev.day}) = ${prev.cumulative.toLocaleString('en-IN')}, h = ${h}`,
          `f'(${curr.day}) ≈ (${curr.cumulative} - ${prev.cumulative}) / ${h}`,
          `f'(${curr.day}) ≈ ${(curr.cumulative - prev.cumulative).toFixed(2)} / ${h}`
        ],
        value: (curr.cumulative - prev.cumulative) / h,
        unit: 'Rs./day',
        explanation: `Compared to Day ${prev.day}, your spending grew by Rs. ${((curr.cumulative - prev.cumulative) / h).toLocaleString('en-IN')} per day.`
      }
    : {
        available: false,
        formula: "f'(x) ≈ [f(x) - f(x - h)] / h",
        reason: `Backward difference requires Day ${curr.day - 1} data, which does not exist before Day 1.`
      };

  // C. Central Difference: f'(x) ≈ [f(x+h) - f(x-h)] / (2h)
  const central =
    prev && next
      ? {
          available: true,
          formula: "f'(x) ≈ [f(x + h) - f(x - h)] / (2h)",
          steps: [
            `f(${next.day}) = ${next.cumulative.toLocaleString('en-IN')}, f(${prev.day}) = ${prev.cumulative.toLocaleString('en-IN')}, 2h = ${2 * h}`,
            `f'(${curr.day}) ≈ (${next.cumulative} - ${prev.cumulative}) / ${2 * h}`,
            `f'(${curr.day}) ≈ ${(next.cumulative - prev.cumulative).toFixed(2)} / ${2 * h}`
          ],
          value: (next.cumulative - prev.cumulative) / (2 * h),
          unit: 'Rs./day',
          explanation: `Averaging both sides around Day ${curr.day}, your balanced spending rate is Rs. ${((next.cumulative - prev.cumulative) / (2 * h)).toLocaleString('en-IN')} per day.`
        }
      : {
          available: false,
          formula: "f'(x) ≈ [f(x + h) - f(x - h)] / (2h)",
          reason: `Central difference requires both Day ${curr.day - 1} and Day ${curr.day + 1} data.`
        };

  // D. Second Derivative: f''(x) ≈ [f(x+h) - 2f(x) + f(x-h)] / h²
  let second = null;
  if (prev && next) {
    const val = (next.cumulative - 2 * curr.cumulative + prev.cumulative) / (h * h);
    let accelText = 'Your spending pace is steady (zero acceleration).';
    if (val > 0) {
      accelText = `Spending is ACCELERATING by Rs. ${val.toLocaleString('en-IN')} per day² — your daily expenses are growing faster.`;
    } else if (val < 0) {
      accelText = `Spending is DECELERATING by Rs. ${Math.abs(val).toLocaleString('en-IN')} per day² — your daily expenses are slowing down.`;
    }
    second = {
      available: true,
      formula: "f''(x) ≈ [f(x + h) - 2f(x) + f(x - h)] / h²",
      steps: [
        `f(${next.day}) = ${next.cumulative}, f(${curr.day}) = ${curr.cumulative}, f(${prev.day}) = ${prev.cumulative}`,
        `f''(${curr.day}) ≈ (${next.cumulative} - 2(${curr.cumulative}) + ${prev.cumulative}) / ${h}²`,
        `f''(${curr.day}) ≈ ${next.cumulative - 2 * curr.cumulative + prev.cumulative} / 1`
      ],
      value: val,
      unit: 'Rs./day²',
      explanation: accelText
    };
  } else {
    second = {
      available: false,
      formula: "f''(x) ≈ [f(x + h) - 2f(x) + f(x - h)] / h²",
      reason: `Second derivative requires both Day ${curr.day - 1} and Day ${curr.day + 1} data.`
    };
  }

  return { forward, backward, central, second };
}
