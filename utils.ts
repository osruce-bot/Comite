/**
 * Adds days to a given date string (ISO format YYYY-MM-DD)
 */
export const addDays = (dateString: string, days: number): string => {
  const date = new Date(dateString);
  // Fix timezone offset issues by operating on UTC or forcing noon
  const result = new Date(date.valueOf());
  result.setDate(result.getDate() + days);
  return result.toISOString().split('T')[0];
};

/**
 * Returns number of days remaining until deadline.
 * Negative numbers mean overdue.
 */
export const getDaysRemaining = (deadline: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0); // Normalize to midnight
  // Create UTC dates to avoid DST issues
  const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const utcTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());

  const diffTime = utcTarget - utcToday;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
  return diffDays;
};

export const formatDate = (dateString: string | null): string => {
  if (!dateString) return '-';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

export const getSeverityColor = (severity?: string) => {
  switch (severity) {
    case 'Amonestación': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Leve': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'Grave': return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Muy Grave': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

export const getPhaseLabel = (phase: string) => {
    return phase.charAt(0).toUpperCase() + phase.slice(1);
}

export const calculateSanction = (severity: string, uitValue: number) => {
  switch (severity) {
    case 'Amonestación':
      // 0 a S/. 50 soles. Default to 0, editable by user.
      return { amount: 0, ban: 'Carta de amonestación' };
    case 'Leve':
      // 5% UIT, Inhabilitación por 3 meses
      return { amount: uitValue * 0.05, ban: 'Inhabilitación por 3 meses' };
    case 'Grave':
      // 7% UIT, Inhabilitación por 6 meses
      return { amount: uitValue * 0.07, ban: 'Inhabilitación por 6 meses' };
    case 'Muy Grave':
      // 10% UIT, Inhabilitación por 1 año
      return { amount: uitValue * 0.10, ban: 'Inhabilitación por 1 año' };
    default:
      return { amount: 0, ban: '' };
  }
};