import {

  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer

} from 'recharts'

export default function StockChart({

  data

}) {

  return (

    <div className="h-40 w-full">

      <ResponsiveContainer width="100%" height="100%">

        <LineChart data={data}>

          <XAxis
            dataKey="time"
            hide
          />

          <YAxis hide />

          <Tooltip />

          <Line

            type="monotone"

            dataKey="price"

            stroke="#00ff88"

            strokeWidth={2}

            dot={false}

          />

        </LineChart>

      </ResponsiveContainer>

    </div>
  )
}