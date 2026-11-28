/** Ícono de Material Symbols para una especialidad. */
export function iconoEspecialidad(nombre: string) {
  const n = nombre.toLowerCase();
  if (n.includes('cardio')) return 'cardiology';
  if (n.includes('pediat')) return 'child_care';
  if (n.includes('derma')) return 'dermatology';
  if (n.includes('gineco') || n.includes('obstet')) return 'pregnant_woman';
  if (n.includes('trauma')) return 'orthopedics';
  if (n.includes('interna')) return 'stethoscope';
  return 'medical_services';
}
