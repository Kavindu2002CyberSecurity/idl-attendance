export const DEPARTMENTS = [
  "Production",
  "Sales",
  "QC",
  "RMS",
  "Bungalow",
  "HR",
  "Sales Office",
  "QC Assistance",
  "Garden",
] as const;

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function evaluateGateAccess(params: {
  latitude: number;
  longitude: number;
  department: string;
  isColomboDeliverySales: boolean;
}) {
  const gateLat = parseFloat(process.env.IDL_MAIN_GATE_LAT || "7.4863");
  const gateLng = parseFloat(process.env.IDL_MAIN_GATE_LNG || "80.3623");
  const allowedRadius = parseInt(
    process.env.IDL_GATE_RADIUS_METERS || "150",
    10
  );

  const distanceMeters = calculateDistanceMeters(
    params.latitude,
    params.longitude,
    gateLat,
    gateLng
  );

  const isInsideGate = distanceMeters <= allowedRadius;
  const canDoOutstation =
    params.department === "Sales" || params.isColomboDeliverySales;

  return {
    distanceMeters,
    allowedRadius,
    isInsideGate,
    canDoOutstation,
    isOutstationVisit: !isInsideGate && canDoOutstation,
    allowed: isInsideGate || canDoOutstation,
  };
}

export function getSriLankaDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
