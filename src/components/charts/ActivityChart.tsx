import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface ActivityChartProps {
  data: {
    leetcode?: number;
    videos?: number;
    courses?: number;
    contests?: number;
    agents?: number;
    [key: string]: number | undefined;
  };
}

const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#f59e0b', '#10b981'];

const ActivityChart: React.FC<ActivityChartProps> = ({ data }) => {
  // Convert the data object to an array format for the chart
  const chartData = Object.entries(data)
    .filter(([_, value]) => value && value > 0)
    .map(([key, value], index) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value,
      color: COLORS[index % COLORS.length]
    }));

  // Custom tooltip content
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-brand-dark-lighter p-2 rounded-md border border-brand-purple/20 text-sm">
          <p className="font-medium">{payload[0].name}</p>
          <p className="text-gray-400">{`Count: ${payload[0].value}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-64">
      {chartData.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                innerRadius={40}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          
          <div className="flex flex-wrap justify-center gap-4 mt-4">
            {chartData.map((entry, index) => (
              <div key={`legend-${index}`} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                ></div>
                <span className="text-sm">{entry.name}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-400">No activity data available</p>
        </div>
      )}
    </div>
  );
};

export default ActivityChart; 