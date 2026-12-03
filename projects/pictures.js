{
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { ink: css('--ink'), soft: css('--soft'), red: css('--red'), sage: css('--sage') };
  const fit = cv => {
    const d = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g, W, H };
  };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const buttons = (el, labels, onPick) => { el.innerHTML = ''; return labels.map(l => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.addEventListener('click', () => onPick(l, b)); el.appendChild(b); return b; }); };

  /* I. Guess the language */
  {
    const S = {
      'C': `#include <stdio.h>
#include <stdlib.h>

typedef struct node {
    int value;
    struct node *next;
} node_t;

int sum_list(node_t *head) {
    int total = 0;
    while (head != NULL) {
        total += head->value;
        head = head->next;
    }
    return total;
}`,
      'C++': `#include <vector>
#include <algorithm>
#include <iostream>

template <typename T>
T median(std::vector<T> v) {
    std::sort(v.begin(), v.end());
    auto n = v.size();
    return n % 2 ? v[n / 2]
                 : (v[n / 2 - 1] + v[n / 2]) / 2;
}

int main() {
    std::vector<double> runs{0.82, 0.86, 0.91};
    std::cout << median(runs) << std::endl;
    return 0;
}`,
      'C#': `using System;
using System.Linq;

namespace Seeds
{
    public class Experiment
    {
        public string Name { get; set; }
        public double[] Scores { get; set; }

        public double Spread()
        {
            return Scores.Max() - Scores.Min();
        }
    }
}`,
      'Go': `package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    for seed := 0; seed < 4; seed++ {
        wg.Add(1)
        go func(s int) {
            defer wg.Done()
            fmt.Println("training with seed", s)
        }(seed)
    }
    wg.Wait()
}`,
      'Python': `import random
from statistics import mean, stdev


def train(seed: int) -> float:
    random.seed(seed)
    return 0.86 + random.gauss(0, 0.02)


def report(seeds):
    scores = [train(s) for s in seeds]
    print(f"mean {mean(scores):.3f}")
    print(f"std  {stdev(scores):.3f}")
    return scores


if __name__ == "__main__":
    report(range(10))`,
      'Ruby': `require 'json'

class Forecast
  attr_reader :hours

  def initialize(hours)
    @hours = hours
  end

  def total_kwh
    hours.sum { |h| h[:kw] * 0.5 }
  end

  def to_json(*args)
    { total: total_kwh }.to_json(*args)
  end
end`,
      'Rust': `use std::collections::HashMap;

fn count_words(text: &str) -> HashMap<&str, usize> {
    let mut counts = HashMap::new();
    for word in text.split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;
    }
    counts
}

fn main() {
    let counts = count_words("seed seed run");
    for (word, n) in &counts {
        println!("{word}: {n}");
    }
}`,
      'Java': `import java.util.ArrayList;
import java.util.List;

public class Crowd {
    private final List<Agent> agents = new ArrayList<>();

    public void add(Agent agent) {
        agents.add(agent);
    }

    public int evacuated() {
        return (int) agents.stream()
            .filter(Agent::isOut)
            .count();
    }
}`
    };
    const NAMES = Object.keys(S), cv = document.getElementById('code-c'), px = document.getElementById('px'), read = document.getElementById('code-read'), gEl = document.getElementById('code-g');
    const off = document.createElement('canvas'), og = off.getContext('2d');
    let V = fit(cv), deck = shuffle([...NAMES]), cur, done = false, score = 0, tries = 0;
    const draw = () => {
      const { g, W, H } = V, lines = S[cur].split('\n');
      off.width = W; off.height = H;
      og.fillStyle = '#000'; og.fillRect(0, 0, W, H);
      const fs = Math.min(17, (H - 20) / 17.5, (W - 20) / 30);
      og.fillStyle = '#fff'; og.font = `${fs}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`; og.textBaseline = 'top';
      lines.forEach((l, i) => og.fillText(l, 12, 10 + i * fs * 1.18));
      const k = +px.value / 100, res = Math.max(18, Math.round(W * (1 - k * 0.94)));
      g.clearRect(0, 0, W, H);
      if (k <= 0) { g.drawImage(off, 0, 0, W, H); return; }
      const t = document.createElement('canvas'); t.width = res; t.height = Math.round(res * H / W);
      t.getContext('2d').drawImage(off, 0, 0, t.width, t.height);
      g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, W, H); g.imageSmoothingEnabled = true;
    };
    const next = () => {
      if (!deck.length) deck = shuffle([...NAMES]);
      cur = deck.pop(); done = false; draw();
      buttons(gEl, NAMES, (l, b) => {
        if (done) return;
        if (l === cur) { b.classList.add('right'); done = true; score++; tries++; read.innerHTML = `Yes, <b>${cur}</b>. ${['C', 'C++', 'C#'].includes(cur) ? 'The C family was the hardest for the network too.' : cur === 'Python' ? 'The network found Python easiest of all.' : 'The network agrees.'} Score ${score} of ${tries}.`; }
        else { b.classList.add('wrong'); b.disabled = true; }
      });
      read.textContent = 'Pick a language. Try the slider first if you want a challenge.';
    };
    px.addEventListener('input', draw);
    document.getElementById('code-new').addEventListener('click', () => { if (!done) tries++; next(); });
    new ResizeObserver(() => { V = fit(cv); draw(); }).observe(cv);
    next();
  }

  /* II. What is this person doing? */
  {
    const ACT = ['Walking', 'Jogging', 'Upstairs', 'Downstairs', 'Standing', 'Sitting'];
    const cv = document.getElementById('har-c'), read = document.getElementById('har-read'), gEl = document.getElementById('har-g');
    let V = fit(cv), cur, sig, done = false, score = 0, tries = 0;
    const gen = a => {
      const n = (s = 1) => (Math.random() - 0.5) * 2 * s, ph = Math.random() * 6.28, X = [], Y = [], Z = [];
      const P = { Walking: [10, 5, 1.2], Jogging: [7, 11, 2], Upstairs: [12, 3.5, 1.6], Downstairs: [8.5, 5.5, 2], Standing: [0, 0, 0.3], Sitting: [0, 0, 0.25] }[a];
      let pause = 0;
      for (let t = 0; t < 100; t++) {
        const w = P[0] ? 6.2832 / P[0] : 0;
        let amp = P[1];
        if (a === 'Upstairs') { if (pause > 0) { pause--; amp = 0.8; } else if (Math.random() < 0.02) pause = 12; }
        const s = Math.sin(w * t + ph), s2 = Math.sin(2 * w * t + ph);
        if (a === 'Sitting') { X.push(1.5 + n(P[2])); Y.push(2 + n(P[2])); Z.push(9 + n(P[2])); continue; }
        if (a === 'Standing') { X.push(-0.5 + n(P[2])); Y.push(9.6 + n(P[2])); Z.push(0.8 + n(P[2])); continue; }
        X.push(amp * 0.5 * s2 + n(P[2]));
        Y.push(9 + amp * s + (a === 'Jogging' ? amp * 0.4 * Math.sign(s) : 0) + n(P[2]));
        Z.push(amp * 0.4 * Math.sin(w * t + ph + 1.3) + n(P[2]));
      }
      return [X, Y, Z];
    };
    const draw = () => {
      const { g, W, H } = V, x = t => 10 + t / 99 * (W - 20), y = v => H / 2 - v / 20 * (H / 2 - 10);
      g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e6e6e6'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y(0)); g.lineTo(W, y(0)); g.stroke();
      ['#d62728', '#2ca02c', '#1f77b4'].forEach((c, k) => { g.beginPath(); sig[k].forEach((v, t) => t ? g.lineTo(x(t), y(v)) : g.moveTo(x(t), y(v))); g.strokeStyle = c; g.lineWidth = 1.6; g.stroke(); });
    };
    const next = () => {
      cur = ACT[Math.floor(Math.random() * ACT.length)]; sig = gen(cur); done = false; draw();
      buttons(gEl, ACT, (l, b) => {
        if (done) return;
        if (l === cur) { b.classList.add('right'); done = true; score++; tries++; read.innerHTML = `Yes, <b>${cur.toLowerCase()}</b>. ${cur === 'Upstairs' || cur === 'Downstairs' ? 'Stairs were the one thing the model mixed up, 5% of the time.' : 'That is the explainability argument: you just read a sensor.'} Score ${score} of ${tries}.`; }
        else { b.classList.add('wrong'); b.disabled = true; }
      });
      read.textContent = 'Read the lines: how tall, how fast, how regular?';
    };
    document.getElementById('har-new').addEventListener('click', () => { if (!done) tries++; next(); });
    new ResizeObserver(() => { V = fit(cv); draw(); }).observe(cv);
    next();
  }
}
