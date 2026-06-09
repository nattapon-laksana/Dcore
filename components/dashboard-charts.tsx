"use client";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface ChartData {
  labels: string[];
  orders: number[];
  revenue: number[];
}

export function DashboardCharts({ data }: { data: ChartData }) {
  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: "rgba(128,128,128,0.1)" } },
      y: { grid: { color: "rgba(128,128,128,0.1)" } },
    },
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Orders / Day (30d)</CardTitle>
        </CardHeader>
        <CardContent>
          <Bar
            data={{
              labels: data.labels,
              datasets: [
                {
                  data: data.orders,
                  backgroundColor: "#C68B4599",
                  borderRadius: 4,
                },
              ],
            }}
            options={chartOptions}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Revenue / Day (30d)</CardTitle>
        </CardHeader>
        <CardContent>
          <Line
            data={{
              labels: data.labels,
              datasets: [
                {
                  data: data.revenue,
                  borderColor: "#8C5A36",
                  backgroundColor: "#8C5A361a",
                  fill: true,
                  tension: 0.3,
                },
              ],
            }}
            options={chartOptions}
          />
        </CardContent>
      </Card>
    </div>
  );
}
