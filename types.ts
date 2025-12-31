export interface SensorData {
  id: string;
  name: string;
  value: number;
  unit: string;
  status: 'healthy' | 'warning' | 'critical';
  trend: number[];
  rms?: number;
  peak?: number;
  phaseBalance?: number;
  imbalance?: number;
}

export interface ComponentStatus {
  name: string;
  status: 'Healthy' | 'Warning' | 'Critical';
  healthScore: number;
  temp: number;
  vibration: number;
  sensors: number;
  faults: boolean;
}

export interface DiagnosisStep {
  id: number;
  title: string;
  description: string;
  completed: boolean;
}

export interface DiagnosisSession {
  id: string;
  machineName: string;
  componentName: string;
  status: 'Available' | 'Planned';
  disassemblyStatus: 'Planned' | 'In Progress' | 'Completed';
}