import React from 'react';

export interface KeywordMover {
  id: string;
  keyword: string;
  previousPosition: number;
  currentPosition: number;
}

interface MoversProps {
  improved: KeywordMover[];
  declined: KeywordMover[];
}

export const Movers: React.FC<MoversProps> = ({ improved, declined }) => {
  const getBadgeColor = (position: number) => {
    if (position <= 3) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400';
    if (position <= 10) return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400';
    if (position <= 20) return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
    return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400';
  };

  const MoverTable = ({ 
    title, 
    data, 
    type 
  }: { 
    title: string; 
    data: KeywordMover[]; 
    type: 'gain' | 'drop' 
  }) => (
    <div className="flex-1 min-w-[300px]">
      <div className="mb-3 px-2">
        <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          {title}
        </h4>
      </div>
      <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Keyword
              </th>
              <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Was
              </th>
              <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Now
              </th>
              <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Change
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-800 bg-white dark:bg-gray-900">
            {data.length > 0 ? (
              data.map((item) => {
                const diff = Math.abs(item.previousPosition - item.currentPosition);
                return (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                      {item.keyword}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-gray-500 dark:text-gray-400">
                      #{item.previousPosition}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getBadgeColor(item.currentPosition)}`}>
                        #{item.currentPosition}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-right font-medium">
                      {type === 'gain' ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                          ▲ {diff}
                        </span>
                      ) : (
                        <span className="text-red-600 dark:text-red-400 flex items-center justify-end gap-1">
                          ▼ {diff}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  No {type === 'gain' ? 'gains' : 'drops'} this week
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full">
      <MoverTable title="Biggest Gains This Week" data={improved} type="gain" />
      <MoverTable title="Biggest Drops This Week" data={declined} type="drop" />
    </div>
  );
};
