/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SNMPDevice {
  id: string;
  name: string;
  ip: string;
  status: 'online' | 'warning' | 'offline';
  role: 'router' | 'switch' | 'server' | 'firewall' | 'printer' | 'iot';
  snmpVersion: 'v1' | 'v2c' | 'v3';
  communityRead: string;
  communityWrite: string;
  port: number;
  uptime: string;
  lastActive: string;
  description: string;
}

export interface MibNode {
  oid: string;
  name: string;
  type: 'OctetString' | 'Integer32' | 'TimeTicks' | 'Counter32' | 'Gauge32' | 'IpAddress' | 'Container';
  value: string | number;
  access: 'read-only' | 'read-write' | 'not-accessible';
  description: string;
}

export interface SNMPRequestLog {
  id: string;
  timestamp: string;
  deviceIp: string;
  type: 'GET' | 'GET-NEXT' | 'SET' | 'WALK';
  oid: string;
  status: 'SUCCESS' | 'ERROR';
  errorDetail?: string;
  responseValue?: string;
  responseType?: string;
}

export interface SNMPTrap {
  id: string;
  timestamp: string;
  deviceIp: string;
  deviceName: string;
  genericTrap: 'coldStart' | 'warmStart' | 'linkDown' | 'linkUp' | 'authenticationFailure' | 'egpNeighborLoss' | 'enterpriseSpecific';
  specificTrapCode: number;
  enterpriseOid: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  variables: { oid: string; value: string; type: string }[];
}

export interface DeviceMetrics {
  timestamp: string;
  cpu: number;
  memory: number;
  bandwidthIn: number; // Mbps
  bandwidthOut: number; // Mbps
  ping: number; // ms
  packetLoss: number; // %
}
