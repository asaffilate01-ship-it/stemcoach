import { useId } from "react";
import { parsePoint, validGrid, type CoordinateGrid } from "@/lib/coordinatePractice";

interface Props { grid: CoordinateGrid; value: string; onChange: (value: string) => void; disabled?: boolean }
export function CoordinateInput({ grid, value, onChange, disabled }: Props) {
  const id = useId();
  if (!validGrid(grid)) return null;
  const ticks = Array.from({length:grid.max-grid.min+1},(_,i)=>grid.min+i);
  const point = parsePoint(value,grid);
  const scale = 280/(grid.max-grid.min);
  const px = (x:number)=>20+(x-grid.min)*scale;
  const py = (y:number)=>20+(grid.max-y)*scale;
  return <div className="space-y-3" dir="ltr">
    <svg viewBox="0 0 320 320" className="mx-auto w-full max-w-sm rounded-xl border bg-background" role="img" aria-label={point ? `Selected point (${point.join(", ")})` : "Cartesian coordinate grid"} >
      {ticks.map(n=><g key={n} stroke="currentColor" strokeOpacity={n===0?0.8:0.14}>
        <line x1={px(n)} x2={px(n)} y1={20} y2={300}/>
        <line x1={20} x2={300} y1={py(n)} y2={py(n)}/>
      </g>)}
      {ticks.map(n=><g key={n} fill="currentColor" fontSize="9">
        <text x={px(n)} y={py(0)+12} textAnchor="middle">{n}</text>
        {n!==0 && <text x={px(0)-5} y={py(n)-3} textAnchor="end">{n}</text>}
      </g>)}
      <text x="308" y={py(0)-5} fill="currentColor" fontSize="11">x</text>
      <text x={px(0)+5} y="12" fill="currentColor" fontSize="11">y</text>
      {point && <circle cx={px(point[0])} cy={py(point[1])} r="5" fill="currentColor" className="text-primary"/>}
    </svg>
    <label htmlFor={id} className="block text-sm font-medium">x, y</label>
    <input id={id} className="w-full rounded-lg border bg-background px-3 py-2 text-sm" value={value} placeholder="2, -3" maxLength={40} disabled={disabled} autoComplete="off" onChange={e=>onChange(e.target.value)}/>
  </div>;
}
