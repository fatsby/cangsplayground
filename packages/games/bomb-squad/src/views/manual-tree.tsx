import { useState, type KeyboardEvent } from "react";

const TREE_WIDTH = 300;
const NODE_HEIGHT = 44;
const LINE_HEIGHT = 13;
const NODE_PAD = 16;
const ROOT = { x: 150, y: 26, w: 168 };
const LEAF_TOP = 118;
const YES_LEAF = { x: 100, w: 188 };
const NO_LEAF = { x: 252, w: 80 };
/** Characters per line that fit the 11px node text in the widest leaf. */
const WRAP = 28;

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

interface TreeNode {
  id: string;
  lines: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  leaf: boolean;
}

/**
 * Decision diagram of one manual: a question, a YES branch that carries the server-authored rule
 * and a NO branch that ends the module. Nodes can be pencil-marked as a purely local aid: marks
 * are not validated, never sent anywhere and cannot traverse the tree. `zoom` scales the drawing
 * inside its scrolling sheet.
 */
export function DecisionTree({
  question,
  rule,
  done,
  zoom,
}: {
  question: string;
  rule: string;
  done: string;
  zoom: number;
}) {
  const [marks, setMarks] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setMarks((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const ruleLines = wrap(rule, WRAP);
  const leafHeight = Math.max(NODE_HEIGHT, ruleLines.length * LINE_HEIGHT + NODE_PAD);
  const nodes: TreeNode[] = [
    {
      id: "question",
      lines: wrap(question, 24),
      x: ROOT.x,
      y: ROOT.y,
      w: ROOT.w,
      h: NODE_HEIGHT,
      leaf: false,
    },
    {
      id: "yes",
      lines: ruleLines,
      x: YES_LEAF.x,
      y: LEAF_TOP + leafHeight / 2,
      w: YES_LEAF.w,
      h: leafHeight,
      leaf: true,
    },
    {
      id: "no",
      lines: wrap(done, 12),
      x: NO_LEAF.x,
      y: LEAF_TOP + leafHeight / 2,
      w: NO_LEAF.w,
      h: leafHeight,
      leaf: true,
    },
  ];
  const height = LEAF_TOP + leafHeight + 12;
  const rootBottom = ROOT.y + NODE_HEIGHT / 2;
  const edge = (leaf: TreeNode, label: "YES" | "NO") => {
    const top = leaf.y - leaf.h / 2;
    const mid = (ROOT.x + leaf.x) / 2 + (label === "YES" ? -8 : 8);
    return (
      <g key={label}>
        <path
          className="edge"
          d={`M${ROOT.x} ${rootBottom}C${ROOT.x} ${rootBottom + 22},${leaf.x} ${top - 22},${leaf.x} ${top}`}
        />
        <text
          className={label === "YES" ? "yes" : "no"}
          x={mid}
          y={rootBottom + 22}
          textAnchor={label === "YES" ? "end" : "start"}
        >
          {label}
        </text>
      </g>
    );
  };
  const key = (id: string) => (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle(id);
    }
  };
  return (
    <svg
      className="tree"
      viewBox={`0 0 ${TREE_WIDTH} ${height}`}
      style={{ width: `${Math.round(TREE_WIDTH * zoom)}px` }}
    >
      {edge(nodes[1]!, "YES")}
      {edge(nodes[2]!, "NO")}
      {nodes.map((node) => {
        const marked = marks.has(node.id);
        const text = node.lines.join(" ");
        return (
          <g
            key={node.id}
            className={`node${node.leaf ? " leaf" : ""}`}
            role="button"
            tabIndex={0}
            aria-pressed={marked}
            aria-label={`${text}${marked ? ", marked" : ""}. Toggle pencil mark`}
            onClick={() => toggle(node.id)}
            onKeyDown={key(node.id)}
          >
            <rect
              className="mark"
              x={node.x - node.w / 2 - 5}
              y={node.y - node.h / 2 - 5}
              width={node.w + 10}
              height={node.h + 10}
              rx="12"
            />
            <rect
              x={node.x - node.w / 2}
              y={node.y - node.h / 2}
              width={node.w}
              height={node.h}
              rx="8"
            />
            {node.lines.map((line, i) => (
              <text
                key={i}
                x={node.x}
                y={node.y + (i - (node.lines.length - 1) / 2) * LINE_HEIGHT + 4}
                textAnchor="middle"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
