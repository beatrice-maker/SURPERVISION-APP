/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { SNMPDevice, MibNode, SNMPTrap, DeviceMetrics, SNMPRequestLog } from './src/types.js';

const app = express();
app.use(express.json());

const PORT = 3000;

// Configuration initiale des équipements supervisés
let devices: SNMPDevice[] = [
  {
    id: 'dev-1',
    name: 'Cisco Integrated Router 2911',
    ip: '192.168.10.1',
    status: 'online',
    role: 'router',
    snmpVersion: 'v2c',
    communityRead: 'public',
    communityWrite: 'private',
    port: 161,
    uptime: '15 jours, 04:32:10',
    lastActive: new Date().toISOString(),
    description: 'Routeur d\'accès d\'entreprise - Gateway de site local principal.',
  },
  {
    id: 'dev-2',
    name: 'HP ProCurve Switch 2920 L3',
    ip: '192.168.10.10',
    status: 'online',
    role: 'switch',
    snmpVersion: 'v2c',
    communityRead: 'public',
    communityWrite: 'private',
    port: 161,
    uptime: '42 jours, 11:15:33',
    lastActive: new Date().toISOString(),
    description: 'Switch coeur de réseau local de distribution (L3 vlan routing).',
  },
  {
    id: 'dev-3',
    name: 'Debian Linux 12 Web Server',
    ip: '192.168.10.50',
    status: 'online',
    role: 'server',
    snmpVersion: 'v3',
    communityRead: 'public',
    communityWrite: 'private',
    port: 161,
    uptime: '128 jours, 22:04:15',
    lastActive: new Date().toISOString(),
    description: 'Serveur de production Web Apache/Node - Stockage Base de données.',
  },
  {
    id: 'dev-4',
    name: 'Fortinet FortiGate 60F',
    ip: '192.168.10.254',
    status: 'online',
    role: 'firewall',
    snmpVersion: 'v2c',
    communityRead: 'public',
    communityWrite: 'secure_write',
    port: 161,
    uptime: '8 jours, 01:23:44',
    lastActive: new Date().toISOString(),
    description: 'Pare-feu périphérique et concentrateur de connexions VPN SSL / IPsec.',
  },
  {
    id: 'dev-5',
    name: 'Imprimante Réseau HP LaserJet',
    ip: '192.168.10.80',
    status: 'warning',
    role: 'printer',
    snmpVersion: 'v1',
    communityRead: 'public',
    communityWrite: 'private',
    port: 161,
    uptime: '2 jours, 18:40:02',
    lastActive: new Date().toISOString(),
    description: 'Imprimante laser partagée bureau marketing - Alerte niveau tonner bas.',
  },
];

// OIDs MIB simulés par équipement
const initialMibDb: Record<string, MibNode[]> = {
  'dev-1': [
    { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', value: 'Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.4(3)M3, RELEASE SOFTWARE (fc2)', access: 'read-only', description: 'Description physique et logicielle de l\'équipement.' },
    { oid: '1.3.6.1.2.1.1.2.0', name: 'sysObjectID', type: 'OctetString', value: '1.3.6.1.4.1.9.1.1211', access: 'read-only', description: 'OID d\'identification constructeur de l\'appareil.' },
    { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', value: 131233000, access: 'read-only', description: 'Temps écoulé depuis le dernier démarrage (en 1/100 de secondes).' },
    { oid: '1.3.6.1.2.1.1.4.0', name: 'sysContact', type: 'OctetString', value: 'admin@notre-entreprise.fr', access: 'read-write', description: 'Contact de l\'administrateur réseau.' },
    { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString', value: 'ROUTER-MAIN-01', access: 'read-write', description: 'Nom d\'hôte complet de l\'équipement réseau.' },
    { oid: '1.3.6.1.2.1.1.6.0', name: 'sysLocation', type: 'OctetString', value: 'Paris Siege - Local Technique A', access: 'read-write', description: 'Emplacement géographique de l\'équipement.' },
    { oid: '1.3.6.1.2.1.1.7.0', name: 'sysServices', type: 'Integer32', value: 78, access: 'read-only', description: 'Numéro codant les services réseaux fournis.' },
    { oid: '1.3.6.1.2.1.2.1.0', name: 'ifNumber', type: 'Integer32', value: 3, access: 'read-only', description: 'Nombre d\'interfaces réseau gérées.' },
    { oid: '1.3.6.1.2.1.2.2.1.1.1', name: 'ifIndex.1', type: 'Integer32', value: 1, access: 'read-only', description: 'Index d\'identification de l\'interface 1.' },
    { oid: '1.3.6.1.2.1.2.2.1.2.1', name: 'ifDescr.1', type: 'OctetString', value: 'GigabitEthernet0/0 (Internet WAN)', access: 'read-only', description: 'Nom de l\'interface 1.' },
    { oid: '1.3.6.1.2.1.2.2.1.3.1', name: 'ifType.1', type: 'Integer32', value: 6, access: 'read-only', description: 'Type d\'interface (6 = ethernetCsmacd).' },
    { oid: '1.3.6.1.2.1.2.2.1.5.1', name: 'ifSpeed.1', type: 'Gauge32', value: 1000000000, access: 'read-only', description: 'Vitesse de bande passante maximale théorique (bps).' },
    { oid: '1.3.6.1.2.1.2.2.1.7.1', name: 'ifAdminStatus.1', type: 'Integer32', value: 1, access: 'read-write', description: 'Statut de configuration désiré (1=up, 2=down, 3=testing).' },
    { oid: '1.3.6.1.2.1.2.2.1.8.1', name: 'ifOperStatus.1', type: 'Integer32', value: 1, access: 'read-only', description: 'Statut opérationnel actuel de l\'interface.' },
    { oid: '1.3.6.1.2.1.2.2.1.10.1', name: 'ifInOctets.1', type: 'Counter32', value: 456721092, access: 'read-only', description: 'Octets d\'entrée d\'interface.' },
    { oid: '1.3.6.1.2.1.2.2.1.16.1', name: 'ifOutOctets.1', type: 'Counter32', value: 398124890, access: 'read-only', description: 'Octets de sortie d\'interface.' },
    { oid: '1.3.6.1.2.1.2.2.1.1.2', name: 'ifIndex.2', type: 'Integer32', value: 2, access: 'read-only', description: 'Index d\'identification de l\'interface 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.2.2', name: 'ifDescr.2', type: 'OctetString', value: 'GigabitEthernet0/1 (LAN Interne)', access: 'read-only', description: 'Nom de l\'interface 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.3.2', name: 'ifType.2', type: 'Integer32', value: 6, access: 'read-only', description: 'Type d\'interface 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.5.2', name: 'ifSpeed.2', type: 'Gauge32', value: 1000000000, access: 'read-only', description: 'Vitesse de bande passante maximale d\'interface 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.7.2', name: 'ifAdminStatus.2', type: 'Integer32', value: 1, access: 'read-write', description: 'Statut configuré pour l\'interface 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.8.2', name: 'ifOperStatus.2', type: 'Integer32', value: 1, access: 'read-only', description: 'Statut actif opérationnel pour l\'interface 2.' },
    { oid: '1.3.6.1.2.1.4.1.0', name: 'ipForwarding', type: 'Integer32', value: 1, access: 'read-write', description: 'Indique si le routage IP est actif sur l\'appareil (1=forwarding, 2=not-forwarding).' },
    { oid: '1.3.6.1.4.1.9.9.109.1.1.1.1.3.1', name: 'ciscoCpu5Min', type: 'Gauge32', value: 24, access: 'read-only', description: 'Moyenne d\'utilisation processeur (%) consolidée sur 5 minutes.' },
    { oid: '1.3.6.1.4.1.9.9.13.1.3.1.3.1', name: 'ciscoTemp', type: 'Gauge32', value: 41, access: 'read-only', description: 'Température du châssis en degrés Celsius.' },
  ],
  'dev-2': [
    { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', value: 'HP ProCurve J9727A 2920-24G Switch, revision WB.16.10.0007', access: 'read-only', description: 'Description physique et logicielle.' },
    { oid: '1.3.6.1.2.1.1.2.0', name: 'sysObjectID', type: 'OctetString', value: '1.3.6.1.4.1.11.2.3.7.11', access: 'read-only', description: 'Identificateur constructeur HP.' },
    { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', value: 366213000, access: 'read-only', description: 'Temps depuis démarrage.' },
    { oid: '1.3.6.1.2.1.1.4.0', name: 'sysContact', type: 'OctetString', value: 'noc@notre-entreprise.fr', access: 'read-write', description: 'Contact technique.' },
    { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString', value: 'SWITCH-COEUR-01', access: 'read-write', description: 'Nom de l\'équipement.' },
    { oid: '1.3.6.1.2.1.1.6.0', name: 'sysLocation', type: 'OctetString', value: 'Paris Siege - Local Technique B', access: 'read-write', description: 'Localisation.' },
    { oid: '1.3.6.1.2.1.2.1.0', name: 'ifNumber', type: 'Integer32', value: 24, access: 'read-only', description: 'Nombre d\'interfaces gérées (ports Ethernet).' },
    { oid: '1.3.6.1.2.1.2.2.1.1.1', name: 'ifIndex.1', type: 'Integer32', value: 1, access: 'read-only', description: 'Index port 1.' },
    { oid: '1.3.6.1.2.1.2.2.1.2.1', name: 'ifDescr.1', type: 'OctetString', value: 'port 1 (Vers Routeur Cisco)', access: 'read-only', description: 'Description du port 1.' },
    { oid: '1.3.6.1.2.1.2.2.1.8.1', name: 'ifOperStatus.1', type: 'Integer32', value: 1, access: 'read-only', description: 'Statut du port 1 (1=up).' },
    { oid: '1.3.6.1.2.1.2.2.1.1.2', name: 'ifIndex.2', type: 'Integer32', value: 2, access: 'read-only', description: 'Index port 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.2.2', name: 'ifDescr.2', type: 'OctetString', value: 'port 2 (Serveur Web)', access: 'read-only', description: 'Description du port 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.8.2', name: 'ifOperStatus.2', type: 'Integer32', value: 1, access: 'read-only', description: 'Statut du port 2.' },
    { oid: '1.3.6.1.2.1.2.2.1.1.3', name: 'ifIndex.3', type: 'Integer32', value: 3, access: 'read-only', description: 'Index port 3.' },
    { oid: '1.3.6.1.2.1.2.2.1.2.3', name: 'ifDescr.3', type: 'OctetString', value: 'port 3 (Inutilisé)', access: 'read-only', description: 'Description du port 3.' },
    { oid: '1.3.6.1.2.1.2.2.1.8.3', name: 'ifOperStatus.3', type: 'Integer32', value: 2, access: 'read-only', description: 'Statut opérationnel du port 3 (2=down, car vide).' },
    { oid: '1.3.6.1.2.1.17.1.4.1.1.1', name: 'dot1dTpPortInFrames.1', type: 'Counter32', value: 129038, access: 'read-only', description: 'Trafic entrant de paquets sur port 1.' },
  ],
  'dev-3': [
    { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', value: 'Linux debian-srv 6.1.0-18-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 x86_64', access: 'read-only', description: 'Version système exploitation Debian.' },
    { oid: '1.3.6.1.2.1.1.2.0', name: 'sysObjectID', type: 'OctetString', value: '1.3.6.1.4.1.8072.3.2.10', access: 'read-only', description: 'OID entreprise Net-SNMP.' },
    { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', value: 1113945000, access: 'read-only', description: 'Temps écoulé depuis le dernier boot.' },
    { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString', value: 'debian-web-server-prod', access: 'read-write', description: 'Nom de la VM.' },
    { oid: '1.3.6.1.2.1.25.1.1.0', name: 'hrSystemUptime', type: 'TimeTicks', value: 1113945000, access: 'read-only', description: 'Uptime système matériel.' },
    { oid: '1.3.6.1.2.1.25.2.2.0', name: 'hrMemorySize', type: 'Integer32', value: 8388608, access: 'read-only', description: 'Mémoire RAM système physique estimée (KB).' },
    { oid: '1.3.6.1.4.1.2021.10.1.3.1', name: 'laLoadInt.1', type: 'Integer32', value: 15, access: 'read-only', description: 'Charge processeur instantanée de la machine (x100).' },
    { oid: '1.3.6.1.4.1.2021.4.6.0', name: 'memAvailReal', type: 'Integer32', value: 5210984, access: 'read-only', description: 'Mémoire vive disponible (KB).' },
    { oid: '1.3.6.1.4.1.2021.9.1.9.1', name: 'dskPercent.1', type: 'Integer32', value: 64, access: 'read-only', description: 'Taux de remplissage de la partition disque racine %.' },
  ],
  'dev-4': [
    { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', value: 'Fortinet FortiGate 60F v7.2.4 Build 1396 (GA)', access: 'read-only', description: 'Sytème d\'exploitation routeur/firewall Fortinet.' },
    { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', value: 69424000, access: 'read-only', description: 'Temps d\'activité.' },
    { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString', value: 'HQ-FIREWALL-FG60F', access: 'read-write', description: 'Nom d\'hôte réseau local.' },
    { oid: '1.3.6.1.2.1.1.6.0', name: 'sysLocation', type: 'OctetString', value: 'Armoire Démarcation Fibre Optique', access: 'read-write', description: 'Localisation.' },
    { oid: '1.3.6.1.4.1.12356.101.4.1.3.0', name: 'fgCpu', type: 'Gauge32', value: 35, access: 'read-only', description: 'Pourcentage direct de CPU d\'inspection de paquets.' },
    { oid: '1.3.6.1.4.1.12356.101.4.1.4.0', name: 'fgMemory', type: 'Gauge32', value: 55, access: 'read-only', description: 'Pourcentage global de mémoire RAM FortiGate.' },
    { oid: '1.3.6.1.4.1.12356.101.12.2.2.1.4.1', name: 'fgVpnTunnelCount', type: 'Integer32', value: 4, access: 'read-only', description: 'Nombre de tunnels VPN actifs connectés.' },
  ],
  'dev-5': [
    { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', value: 'HP LaserJet Enterprise M506 MFP, Firmware Version 3.4.1', access: 'read-only', description: 'Pilote imprimante laser autonome HP.' },
    { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', value: 17280200, access: 'read-only', description: 'Temps d\'uptime de l\'imprimante.' },
    { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString', value: 'PRINTER-MKT-01', access: 'read-write', description: 'Nom réseau.' },
    { oid: '1.3.6.1.2.1.43.11.1.1.6.1.1', name: 'prtMarkerColor', type: 'OctetString', value: 'Noir', access: 'read-only', description: 'Couleur de la cartouche.' },
    { oid: '1.3.6.1.2.1.43.11.1.1.9.1.1', name: 'prtMarkerLevel', type: 'Integer32', value: 12, access: 'read-only', description: 'Niveau d\'encre de l\'imprimante restant (%). Actuellement : 12% (Alerte basse)' },
    { oid: '1.3.6.1.2.1.43.10.2.1.4.1.1', name: 'prtPageCounter', type: 'Counter32', value: 324901, access: 'read-only', description: 'Compteur d\'impressions total à vie.' },
  ],
};

// Base MIB en mémoire modifiable
let mibDb = { ...initialMibDb };

// Historique des journaux d'activité SNMP
let logs: SNMPRequestLog[] = [
  {
    id: 'log-1',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    deviceIp: '192.168.10.1',
    type: 'GET',
    oid: '1.3.6.1.2.1.1.5.0 (sysName)',
    status: 'SUCCESS',
    responseValue: 'ROUTER-MAIN-01',
    responseType: 'OctetString',
  },
  {
    id: 'log-2',
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    deviceIp: '192.168.10.10',
    type: 'WALK',
    oid: '1.3.6.1.2.1.1.0',
    status: 'SUCCESS',
    responseValue: '6 nodes trouvés',
    responseType: 'Container',
  },
];

// Liste des TRAPs SNMP reçus
let traps: SNMPTrap[] = [
  {
    id: 'trap-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1h ago
    deviceIp: '192.168.10.80',
    deviceName: 'Imprimante Réseau HP LaserJet',
    genericTrap: 'enterpriseSpecific',
    specificTrapCode: 3,
    enterpriseOid: '1.3.6.1.4.1.11.1',
    severity: 'warning',
    message: 'Niveau de consommable bas détecté (Toner restant inférieur à 15%).',
    variables: [
      { oid: '1.3.6.1.2.1.43.11.1.1.9.1.1', value: '12', type: 'Integer32' },
    ],
  },
  {
    id: 'trap-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(), // 20m ago
    deviceIp: '192.168.10.1',
    deviceName: 'Cisco Integrated Router 2911',
    genericTrap: 'authenticationFailure',
    specificTrapCode: 0,
    enterpriseOid: '1.3.6.1.4.1.9.1',
    severity: 'critical',
    message: 'Échec d\'authentification SNMP répétée depuis l\'hôte externe 192.168.10.122.',
    variables: [
      { oid: '1.3.6.1.2.1.1.6.0', value: 'Paris Siege - Local Technique A', type: 'OctetString' },
    ],
  },
];

// Génération de métriques d'historique de performance (Recharts)
const generateMockMetrics = (devId: string): DeviceMetrics[] => {
  const result: DeviceMetrics[] = [];
  const baseCpu = devId === 'dev-1' ? 22 : devId === 'dev-2' ? 14 : devId === 'dev-3' ? 45 : devId === 'dev-4' ? 32 : 5;
  const baseMem = devId === 'dev-1' ? 40 : devId === 'dev-2' ? 30 : devId === 'dev-3' ? 62 : devId === 'dev-4' ? 55 : 20;
  const now = Date.now();
  
  // Générer 12 points espacés de 5 minutes
  for (let i = 11; i >= 0; i--) {
    const time = new Date(now - i * 5 * 60 * 1000);
    const timeStr = time.toTimeString().split(' ')[0].substring(0, 5); // HH:MM
    
    // Ajout d'une fluctuation aléatoire réaliste
    const noise = Math.sin(i + devId.charCodeAt(0)) * 5;
    const cpuVal = Math.max(2, Math.min(99, Math.round(baseCpu + noise + Math.random() * 6)));
    const memVal = Math.max(10, Math.min(99, Math.round(baseMem + (noise / 2) + Math.random() * 3)));
    const pingVal = devId === 'dev-5' ? Math.round(15 + Math.random() * 10) : Math.round(2 + Math.random() * 4);
    const pkLoss = Math.random() < 0.05 ? (Math.random() < 0.2 ? 100 : 2) : 0; // occasional loss

    result.push({
      timestamp: timeStr,
      cpu: cpuVal,
      memory: memVal,
      bandwidthIn: Math.round((cpuVal * 1.5 + 10) * 10) / 10,
      bandwidthOut: Math.round((cpuVal * 1.1 + 5) * 10) / 10,
      ping: pingVal,
      packetLoss: pkLoss,
    });
  }
  return result;
};

// Stock temporel des métriques
const metricsDb: Record<string, DeviceMetrics[]> = {
  'dev-1': generateMockMetrics('dev-1'),
  'dev-2': generateMockMetrics('dev-2'),
  'dev-3': generateMockMetrics('dev-3'),
  'dev-4': generateMockMetrics('dev-4'),
  'dev-5': generateMockMetrics('dev-5'),
};

// Mettre à jour périodiquement les métriques pour de l'interactivité "live"
setInterval(() => {
  for (const key in metricsDb) {
    const list = metricsDb[key];
    if (list && list.length > 0) {
      list.shift(); // remove oldest
      
      const lastPoint = list[list.length - 1];
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0].substring(0, 5);
      
      const noise = (Math.random() - 0.5) * 8;
      const deviceObj = devices.find(d => d.id === key);
      
      let baseCpu = lastPoint.cpu;
      let baseMem = lastPoint.memory;
      if (deviceObj && deviceObj.status === 'offline') {
        baseCpu = 0;
        baseMem = 0;
      }

      list.push({
        timestamp: timeStr,
        cpu: Math.max(0, Math.min(100, Math.round(baseCpu + noise))),
        memory: Math.max(0, Math.min(100, Math.round(baseMem + (noise / 2)))),
        bandwidthIn: Math.max(0, Math.round((lastPoint.bandwidthIn + noise * 0.2) * 10) / 10),
        bandwidthOut: Math.max(0, Math.round((lastPoint.bandwidthOut + noise * 0.1) * 10) / 10),
        ping: deviceObj && deviceObj.status === 'offline' ? 999 : Math.max(1, Math.round(lastPoint.ping + (Math.random() - 0.5) * 4)),
        packetLoss: deviceObj && deviceObj.status === 'offline' ? 100 : (Math.random() < 0.02 ? 1 : 0),
      });
    }
  }
}, 15000);

// --- API Endpoints ---

// 1. Lister les équipements supervisés
app.get('/api/devices', (req, res) => {
  res.json(devices);
});

// 2. Ajouter un équipement
app.post('/api/devices', (req, res) => {
  const { name, ip, role, snmpVersion, communityRead, communityWrite, port, description } = req.body;
  if (!name || !ip) {
    return res.status(400).json({ error: 'Le nom et l\'adresse IP de l\'équipement sont requis.' });
  }

  const newId = `dev-${devices.length + 1}`;
  const newDevice: SNMPDevice = {
    id: newId,
    name,
    ip,
    status: 'online',
    role: role || 'server',
    snmpVersion: snmpVersion || 'v2c',
    communityRead: communityRead || 'public',
    communityWrite: communityWrite || 'private',
    port: Number(port) || 161,
    uptime: '0 min',
    lastActive: new Date().toISOString(),
    description: description || 'Équipement configuré manuellement.',
  };

  // Initialisation d'une MIB de base pour cet équipement personnalisé
  const baseMibs: MibNode[] = [
    { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', value: `Generic Simulated ${role} on IP ${ip}`, access: 'read-only', description: 'Description physique de l\'équipement' },
    { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', value: 3600, access: 'read-only', description: 'Uptime' },
    { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString', value: name.toUpperCase().replace(/\s+/g, '-'), access: 'read-write', description: 'Nom réseau' },
    { oid: '1.3.6.1.2.1.2.1.0', name: 'ifNumber', type: 'Integer32', value: 2, access: 'read-only', description: 'Nombre d\'interfaces réseau gérées.' }
  ];

  devices.push(newDevice);
  mibDb[newId] = baseMibs;
  metricsDb[newId] = generateMockMetrics(newId);

  res.status(201).json(newDevice);
});

// 2b. Mettre à jour le statut d'un équipement (Épinglage offline/online pour tester les pannes)
app.post('/api/devices/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  const dev = devices.find(d => d.id === id);
  if (!dev) {
    return res.status(404).json({ error: 'Équipement introuvable.' });
  }

  dev.status = status;
  dev.lastActive = new Date().toISOString();

  // Si on passe offline, on peut générer automatiquement un TRAP d'alerte Link Down !
  if (status === 'offline') {
    const trapId = `trap-${Date.now()}`;
    const newTrap: SNMPTrap = {
      id: trapId,
      timestamp: new Date().toISOString(),
      deviceIp: dev.ip,
      deviceName: dev.name,
      genericTrap: 'linkDown',
      specificTrapCode: 0,
      enterpriseOid: '1.3.6.1.2.1.11',
      severity: 'critical',
      message: `Alerte de coupure de lien (Link Down) : L'équipement à l'adresse ${dev.ip} ne répond plus aux requêtes SNMP.`,
      variables: [
        { oid: '1.3.6.1.2.1.2.2.1.8.1', value: '2', type: 'Integer32' }, // 2 = down
      ]
    };
    traps.unshift(newTrap);
  } else if (status === 'online') {
    const trapId = `trap-${Date.now()}`;
    const newTrap: SNMPTrap = {
      id: trapId,
      timestamp: new Date().toISOString(),
      deviceIp: dev.ip,
      deviceName: dev.name,
      genericTrap: 'linkUp',
      specificTrapCode: 0,
      enterpriseOid: '1.3.6.1.2.1.11',
      severity: 'info',
      message: `Rétablissement du lien réseau (Link Up) détecté et vérifié sur l'hôte ${dev.ip}.`,
      variables: [
        { oid: '1.3.6.1.2.1.2.2.1.8.1', value: '1', type: 'Integer32' }, // 1 = up
      ]
    };
    traps.unshift(newTrap);
  }

  res.json(dev);
});

// 3. Lire les métriques d'un équipement
app.get('/api/devices/:id/metrics', (req, res) => {
  const { id } = req.params;
  const metrics = metricsDb[id] || [];
  res.json(metrics);
});

// 4. Exécuter un SNMP GET
app.post('/api/snmp/get', (req, res) => {
  const { deviceIp, community, version, oid } = req.body;
  const dev = devices.find(d => d.ip === deviceIp);

  if (!dev) {
    return res.status(404).json({ error: `Aucun équipement de confiance trouvé pour l'IP ${deviceIp}` });
  }

  if (dev.status === 'offline') {
    return res.json({
      status: 'ERROR',
      error: 'Timeout d\'attente de réponse de la passerelle SNMP (L\'équipement est hors ligne).',
    });
  }

  const cleanOid = oid.trim().split(' ')[0]; // support OID direct ou format composite
  const devMibs = mibDb[dev.id] || [];
  
  // Chercher par OID ou par nom symbolique
  const node = devMibs.find(m => m.oid === cleanOid || m.name === cleanOid);

  const logId = `log-${Date.now()}`;
  if (node) {
    const responseLog: SNMPRequestLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      deviceIp,
      type: 'GET',
      oid: cleanOid,
      status: 'SUCCESS',
      responseValue: String(node.value),
      responseType: node.type,
    };
    logs.unshift(responseLog);
    res.json({
      status: 'SUCCESS',
      oid: node.oid,
      name: node.name,
      type: node.type,
      value: node.value,
      description: node.description,
    });
  } else {
    // Si l'OID n'est pas précisément dans la base, on simule une erreur SNMP classique : noSuchName
    const errorLog: SNMPRequestLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      deviceIp,
      type: 'GET',
      oid: cleanOid,
      status: 'ERROR',
      errorDetail: 'noSuchName (L\'OID spécifié n\'existe pas sur cet agent)',
    };
    logs.unshift(errorLog);
    res.json({
      status: 'ERROR',
      error: 'noSuchName : L\'agent SNMP ne connaît pas l\'OID demandé ou l\'accès est refusé.',
    });
  }
});

// 5. Exécuter un SNMP GET NEXT
app.post('/api/snmp/getnext', (req, res) => {
  const { deviceIp, oid } = req.body;
  const dev = devices.find(d => d.ip === deviceIp);

  if (!dev) {
    return res.status(404).json({ error: `Équipement introuvable pour l'adresse ${deviceIp}.` });
  }

  if (dev.status === 'offline') {
    return res.json({
      status: 'ERROR',
      error: 'Hôte injoignable (Timeout agent).',
    });
  }

  const cleanOid = oid.trim().split(' ')[0];
  const devMibs = [...(mibDb[dev.id] || [])];
  
  // Trier les MIBs par OID pour avoir une hiérarchie stricte lexicographique
  devMibs.sort((a, b) => {
    const aParts = a.oid.split('.').map(Number);
    const bParts = b.oid.split('.').map(Number);
    for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
      if (aParts[i] === undefined) return -1;
      if (bParts[i] === undefined) return 1;
      if (aParts[i] !== bParts[i]) return aParts[i] - bParts[i];
    }
    return 0;
  });

  // Trouver l'index de l'OID actuel ou la première position où l'OID est supérieur
  let targetNode: MibNode | null = null;
  
  for (const node of devMibs) {
    if (node.oid > cleanOid && node.oid !== cleanOid) {
      targetNode = node;
      break;
    }
  }

  // Si on a tapé l'OID exact, on prend simplement le noeud suivant immédiatement
  const exactIndex = devMibs.findIndex(m => m.oid === cleanOid || m.name === cleanOid);
  if (exactIndex !== -1 && exactIndex < devMibs.length - 1) {
    targetNode = devMibs[exactIndex + 1];
  }

  const logId = `log-${Date.now()}`;
  if (targetNode) {
    const successLog: SNMPRequestLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      deviceIp,
      type: 'GET-NEXT',
      oid: cleanOid,
      status: 'SUCCESS',
      responseValue: String(targetNode.value),
      responseType: targetNode.type,
    };
    logs.unshift(successLog);

    res.json({
      status: 'SUCCESS',
      searchedOid: cleanOid,
      oid: targetNode.oid,
      name: targetNode.name,
      type: targetNode.type,
      value: targetNode.value,
      description: targetNode.description,
    });
  } else {
    const errorLog: SNMPRequestLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      deviceIp,
      type: 'GET-NEXT',
      oid: cleanOid,
      status: 'ERROR',
      errorDetail: 'endOfMibView (Fin de la vue de l\'arbre MIB de cet équipement)',
    };
    logs.unshift(errorLog);

    res.json({
      status: 'ERROR',
      error: 'endOfMibView : Fin de l\'arbre MIB. Aucun OID suivant n\'a été listé après la requète de référence.',
    });
  }
});

// 6. Exécuter un SNMP SET
app.post('/api/snmp/set', (req, res) => {
  const { deviceIp, community, oid, valValue } = req.body;
  const dev = devices.find(d => d.ip === deviceIp);

  if (!dev) {
    return res.status(404).json({ error: `Équipement introuvable pour l'IP ${deviceIp}` });
  }

  if (dev.status === 'offline') {
    return res.json({
      status: 'ERROR',
      error: 'Agent SNMP déconnecté ou injoignable.',
    });
  }

  // Vérifier la communauté d'écriture
  if (community !== dev.communityWrite) {
    return res.json({
      status: 'ERROR',
      error: 'authorizationError / badValue : Communauté SNMP non autorisée en Écritures (Set)',
    });
  }

  const cleanOid = oid.trim().split(' ')[0];
  const devMibs = mibDb[dev.id] || [];
  const node = devMibs.find(m => m.oid === cleanOid || m.name === cleanOid);

  const logId = `log-${Date.now()}`;
  if (!node) {
    return res.json({
      status: 'ERROR',
      error: 'noSuchName : L\'OID n\'est pas géré ou accessible à la modification sur ce serveur.',
    });
  }

  if (node.access === 'read-only' || node.access === 'not-accessible') {
    const errorLog: SNMPRequestLog = {
      id: logId,
      timestamp: new Date().toISOString(),
      deviceIp,
      type: 'SET',
      oid: cleanOid,
      status: 'ERROR',
      errorDetail: 'notWritable (La variable SNMP est en lecture seule)',
    };
    logs.unshift(errorLog);

    return res.json({
      status: 'ERROR',
      error: 'notWritable : Cette variable MIB est configurée en Lecture seule uniquement.',
    });
  }

  // Tenter de convertir le type pour le valoriser
  let parsedValue: any = valValue;
  if (node.type === 'Integer32' || node.type === 'TimeTicks' || node.type === 'Counter32' || node.type === 'Gauge32') {
    const num = Number(valValue);
    if (isNaN(num)) {
      return res.json({
        status: 'ERROR',
        error: `badValue : La valeur '${valValue}' n'est pas un entier valide requis pour le type ${node.type}.`,
      });
    }
    parsedValue = num;
  }

  // Mettre à jour l'OID MIB en mémoire
  node.value = parsedValue;

  // Si on change sysName, mettre aussi à jour le nom du device principal pour un effet visuel immédiat !
  if (node.name === 'sysName') {
    dev.name = String(parsedValue);
  }

  const successLog: SNMPRequestLog = {
    id: logId,
    timestamp: new Date().toISOString(),
    deviceIp,
    type: 'SET',
    oid: cleanOid,
    status: 'SUCCESS',
    responseValue: String(parsedValue),
    responseType: node.type,
  };
  logs.unshift(successLog);

  res.json({
    status: 'SUCCESS',
    oid: node.oid,
    name: node.name,
    type: node.type,
    value: parsedValue,
    description: node.description,
  });
});

// 7. Exécuter un SNMP WALK (parcourt récursif)
app.post('/api/snmp/walk', (req, res) => {
  const { deviceIp, baseOid } = req.body;
  const dev = devices.find(d => d.ip === deviceIp);

  if (!dev) {
    return res.status(404).json({ error: `Équipement de confiance introuvable.` });
  }

  if (dev.status === 'offline') {
    return res.json({
      status: 'ERROR',
      error: 'Agent hors-ligne.',
    });
  }

  const searchPrefix = baseOid.trim() || '1.3.6.1.2.1';
  const devMibs = mibDb[dev.id] || [];

  // Filtrer les OIDs qui commencent par ce préfixe ou si le préfixe est vide/générique (on prend tout)
  const matchedNodes = devMibs.filter(node => {
    // Si l'utilisateur saisit un nom symbolique comme "sysName", on cherche aussi par prefixe OID
    if (searchPrefix === '1.3' || searchPrefix === '1.3.6' || searchPrefix === '1.3.6.1' || searchPrefix === '1.3.6.1.2.1') {
      return true;
    }
    return node.oid.startsWith(searchPrefix) || node.name.startsWith(searchPrefix);
  });

  // Trier les noeuds par ordre lexicographique d'OID
  matchedNodes.sort((a, b) => {
    const aParts = a.oid.split('.').map(Number);
    const bParts = b.oid.split('.').map(Number);
    for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
      if (aParts[i] === undefined) return -1;
      if (bParts[i] === undefined) return 1;
      if (aParts[i] !== bParts[i]) return aParts[i] - bParts[i];
    }
    return 0;
  });

  const logId = `log-${Date.now()}`;
  const successLog: SNMPRequestLog = {
    id: logId,
    timestamp: new Date().toISOString(),
    deviceIp,
    type: 'WALK',
    oid: searchPrefix,
    status: 'SUCCESS',
    responseValue: `${matchedNodes.length} variables trouvées`,
    responseType: 'Container',
  };
  logs.unshift(successLog);

  res.json({
    status: 'SUCCESS',
    baseOid: searchPrefix,
    count: matchedNodes.length,
    results: matchedNodes,
  });
});

// 8. Lister l'historique des requêtes SNMP
app.get('/api/snmp/logs', (req, res) => {
  res.json(logs);
});

// 9. Lister l'ensemble des traps capturés
app.get('/api/snmp/traps', (req, res) => {
  res.json(traps);
});

// 10. Déclencher un TRAP SNMP simulé manuel pour programmation & tests
app.post('/api/snmp/traps/simulate', (req, res) => {
  const { deviceIp, trapType, severity, message, customOid, customVal } = req.body;
  
  const dev = devices.find(d => d.ip === deviceIp) || {
    id: 'unknown',
    name: 'Équipement Externe Inconnu',
    ip: deviceIp || '10.0.0.5',
    status: 'warning',
    role: 'iot',
    uptime: 'N/A'
  };

  const trapId = `trap-${Date.now()}`;
  const newTrap: SNMPTrap = {
    id: trapId,
    timestamp: new Date().toISOString(),
    deviceIp: dev.ip,
    deviceName: dev.name,
    genericTrap: trapType || 'enterpriseSpecific',
    specificTrapCode: trapType === 'enterpriseSpecific' ? 99 : 0,
    enterpriseOid: '1.3.6.1.4.1.9999',
    severity: severity || 'warning',
    message: message || `Notification SNMP Trap d'évènement sur ${dev.name}`,
    variables: [
      {
        oid: customOid || '1.3.6.1.4.1.9999.1.1',
        value: customVal || 'Valeur Trap d\'alerte',
        type: 'OctetString',
      }
    ]
  };

  traps.unshift(newTrap);
  res.status(201).json(newTrap);
});

// 11. Nettoyer les traps ou restaurer la base MIB initiale pour jouer à volonté
app.post('/api/system/reset', (req, res) => {
  mibDb = {
    'dev-1': JSON.parse(JSON.stringify(initialMibDb['dev-1'])),
    'dev-2': JSON.parse(JSON.stringify(initialMibDb['dev-2'])),
    'dev-3': JSON.parse(JSON.stringify(initialMibDb['dev-3'])),
    'dev-4': JSON.parse(JSON.stringify(initialMibDb['dev-4'])),
    'dev-5': JSON.parse(JSON.stringify(initialMibDb['dev-5'])),
  };

  // réeq Nom originel
  devices[0].name = 'Cisco Integrated Router 2911';
  devices[1].name = 'HP ProCurve Switch 2920 L3';
  devices[2].name = 'Debian Linux 12 Web Server';
  devices[3].name = 'Fortinet FortiGate 60F';
  devices[4].name = 'Imprimante Réseau HP LaserJet';

  // clean status
  devices.forEach(d => {
    if (d.id === 'dev-5') d.status = 'warning';
    else d.status = 'online';
  });

  traps = [
    {
      id: 'trap-1',
      timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      deviceIp: '192.168.10.80',
      deviceName: 'Imprimante Réseau HP LaserJet',
      genericTrap: 'enterpriseSpecific',
      specificTrapCode: 3,
      enterpriseOid: '1.3.6.1.4.1.11.1',
      severity: 'warning',
      message: 'Niveau de consommable bas détecté (Toner restant inférieur à 15%).',
      variables: [
        { oid: '1.3.6.1.2.1.43.11.1.1.9.1.1', value: '12', type: 'Integer32' },
      ],
    },
    {
      id: 'trap-2',
      timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
      deviceIp: '192.168.10.1',
      deviceName: 'Cisco Integrated Router 2911',
      genericTrap: 'authenticationFailure',
      specificTrapCode: 0,
      enterpriseOid: '1.3.6.1.4.1.9.1',
      severity: 'critical',
      message: 'Échec d\'authentification SNMP répétée depuis l\'hôte externe 192.168.10.122.',
      variables: [
        { oid: '1.3.6.1.2.1.1.6.0', value: 'Paris Siege - Local Technique A', type: 'OctetString' },
      ],
    },
  ];

  logs = [
    {
      id: 'log-1',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      deviceIp: '192.168.10.1',
      type: 'GET',
      oid: '1.3.6.1.2.1.1.5.0 (sysName)',
      status: 'SUCCESS',
      responseValue: 'ROUTER-MAIN-01',
      responseType: 'OctetString',
    }
  ];

  res.json({ message: 'L\'environnement SNMP de test a été réinitialisé avec succès.' });
});

// Configuration du middleware Vite pour le développement
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Service de prod des fichiers statiques compilés
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Serveur d'administration réseau actif sur http://localhost:${PORT}`);
  });
}

startServer();
