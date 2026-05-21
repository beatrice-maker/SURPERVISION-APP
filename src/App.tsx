/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Network, 
  Activity, 
  Terminal, 
  ArrowRight, 
  PlusCircle, 
  AlertTriangle, 
  CheckCircle2, 
  XOctagon, 
  Search, 
  Send, 
  BellRing, 
  Layers, 
  Wifi, 
  WifiOff, 
  Database, 
  RefreshCw, 
  SlidersHorizontal, 
  Cpu, 
  TrendingUp, 
  BookOpen, 
  HelpCircle, 
  Compass,
  Server, 
  User,
  Sliders,
  Play,
  Sun,
  Moon,
  Globe
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { SNMPDevice, SNMPTrap, DeviceMetrics, SNMPRequestLog, MibNode } from './types.js';
import { RawConsole } from './components/RawConsole.js';
import { MibDictionary } from './components/MibDictionary.js';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'welcome' | 'dashboard' | 'get-set' | 'walk' | 'traps' | 'dictionary'>('welcome');

  // Globalization & Theme State
  const [lang, setLang] = useState<'fr' | 'en'>('fr');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  
  // Translation dispatch function
  const t = (fr: string, en: string) => (lang === 'fr' ? fr : en);

  // Sync isDarkMode to body classlist
  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.remove('light');
    } else {
      document.body.classList.add('light');
    }
  }, [isDarkMode]);

  // Application State
  const [devices, setDevices] = useState<SNMPDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<SNMPDevice | null>(null);
  const [selectedMetricDevice, setSelectedMetricDevice] = useState<SNMPDevice | null>(null);
  const [metricsData, setMetricsData] = useState<DeviceMetrics[]>([]);
  const [traps, setTraps] = useState<SNMPTrap[]>([]);
  const [logs, setLogs] = useState<SNMPRequestLog[]>([]);
  
  // Loading indicators & Auto-refresher
  const [loadingDevices, setLoadingDevices] = useState(false);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // SNMP GET / GET-NEXT state
  const [getQueryOid, setGetQueryOid] = useState('1.3.6.1.2.1.1.1.0'); // defaults to sysDescr
  const [getQueryVersion, setGetQueryVersion] = useState<'v1' | 'v2c' | 'v3'>('v2c');
  const [getQueryCommunity, setGetQueryCommunity] = useState('public');
  const [getResults, setGetResults] = useState<{
    status: 'IDLE' | 'SUCCESS' | 'ERROR';
    oid?: string;
    name?: string;
    type?: string;
    value?: string | number;
    description?: string;
    errorDetail?: string;
  }>({ status: 'IDLE' });

  // SNMP SET state
  const [setQueryOid, setSetQueryOid] = useState('1.3.6.1.2.1.1.5.0'); // defaults to sysName
  const [setQueryValue, setSetQueryValue] = useState('MY-NEW-DEVICE-NAME');
  const [setQueryCommunity, setSetQueryCommunity] = useState('private');
  const [setResults, setSetResults] = useState<{
    status: 'IDLE' | 'SUCCESS' | 'ERROR';
    oid?: string;
    name?: string;
    type?: string;
    value?: string | number;
    description?: string;
    errorDetail?: string;
  }>({ status: 'IDLE' });

  // SNMP WALK State
  const [walkBaseOid, setWalkBaseOid] = useState('1.3.6.1.2.1'); // defaults to MIB-2 tree
  const [walkResults, setWalkResults] = useState<MibNode[]>([]);
  const [walkLoading, setWalkLoading] = useState(false);
  const [walkFilter, setWalkFilter] = useState('');
  const [walkStats, setWalkStats] = useState({ durationMs: 0, status: 'IDLE', errorDetail: '' });

  // TRAPs simulation Form State
  const [trapSimDeviceIp, setTrapSimDeviceIp] = useState('');
  const [trapSimType, setTrapSimType] = useState<'coldStart' | 'warmStart' | 'linkDown' | 'linkUp' | 'authenticationFailure' | 'enterpriseSpecific'>('enterpriseSpecific');
  const [trapSimSeverity, setTrapSimSeverity] = useState<'info' | 'warning' | 'critical'>('warning');
  const [trapSimMsg, setTrapSimMsg] = useState('');
  const [trapSimCustomOid, setTrapSimCustomOid] = useState('1.3.6.1.4.1.9.9.13.1.3'); // custom temperature
  const [trapSimCustomVal, setTrapSimCustomVal] = useState('52 degrés C');

  // New Equipment Form State
  const [showAddDeviceModal, setShowAddDeviceModal] = useState(false);
  const [newDevName, setNewDevName] = useState('');
  const [newDevIp, setNewDevIp] = useState('');
  const [newDevRole, setNewDevRole] = useState<'router' | 'switch' | 'server' | 'firewall' | 'printer' | 'iot'>('server');
  const [newDevVersion, setNewDevVersion] = useState<'v1' | 'v2c' | 'v3'>('v2c');
  const [newDevReadComm, setNewDevReadComm] = useState('public');
  const [newDevWriteComm, setNewDevWriteComm] = useState('private');
  const [newDevPort, setNewDevPort] = useState(161);
  const [newDevDesc, setNewDevDesc] = useState('');

  // Fetch all Devices
  const fetchDevices = async (silently = false) => {
    if (!silently) setLoadingDevices(true);
    try {
      const res = await fetch('/api/devices');
      const data = await res.json();
      setDevices(data);
      if (data.length > 0 && !selectedDevice) {
        setSelectedDevice(data[0]);
        setSelectedMetricDevice(data[0]);
        setTrapSimDeviceIp(data[0].ip);
      }
    } catch (e) {
      console.error('Erreur de chargement des équipements:', e);
    } finally {
      if (!silently) setLoadingDevices(false);
    }
  };

  // Fetch metric data for currently chosen metric device
  const fetchMetrics = async (devId: string) => {
    setLoadingMetrics(true);
    try {
      const res = await fetch(`/api/devices/${devId}/metrics`);
      const data = await res.json();
      setMetricsData(data);
    } catch (e) {
      console.error('Erreur lors du chargement des métriques:', e);
    } finally {
      setLoadingMetrics(false);
    }
  };

  // Fetch traps log and activity logs
  const fetchTrapsAndLogs = async () => {
    try {
      const trapsRes = await fetch('/api/snmp/traps');
      const trapsData = await trapsRes.json();
      setTraps(trapsData);

      const logsRes = await fetch('/api/snmp/logs');
      const logsData = await logsRes.json();
      setLogs(logsData);
    } catch (e) {
      console.error('Erreur lors de la récupération des logs/traps:', e);
    }
  };

  // Run initial loading
  useEffect(() => {
    fetchDevices();
    fetchTrapsAndLogs();
  }, []);

  // Update metrics whenever metric target device changes
  useEffect(() => {
    if (selectedMetricDevice) {
      fetchMetrics(selectedMetricDevice.id);
    }
  }, [selectedMetricDevice]);

  // Periodic polling for realtime look & feel
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchDevices(true);
      fetchTrapsAndLogs();
      if (selectedMetricDevice) {
        // Fetch new metrics points
        fetchMetrics(selectedMetricDevice.id);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, selectedMetricDevice]);

  // Handle toggling device online/offline to demonstrate SNMP fault states
  const toggleDeviceStatus = async (device: SNMPDevice) => {
    const nextStatus = device.status === 'online' ? 'offline' : 'online';
    try {
      const res = await fetch(`/api/devices/${device.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        fetchDevices(true);
        fetchTrapsAndLogs();
      }
    } catch (e) {
      console.error('Erreur de basculement statut de l\'équipement:', e);
    }
  };

  // Handle SNMP GET
  const executeSnmpGet = async () => {
    if (!selectedDevice) return;
    setGetResults({ status: 'IDLE' });
    try {
      const res = await fetch('/api/snmp/get', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIp: selectedDevice.ip,
          community: getQueryCommunity,
          version: getQueryVersion,
          oid: getQueryOid,
        }),
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        setGetResults({
          status: 'SUCCESS',
          oid: data.oid,
          name: data.name,
          type: data.type,
          value: data.value,
          description: data.description,
        });
      } else {
        setGetResults({
          status: 'ERROR',
          errorDetail: data.error,
        });
      }
      fetchTrapsAndLogs();
    } catch (e) {
      setGetResults({
        status: 'ERROR',
        errorDetail: 'Impossible de joindre le service SNMP local.',
      });
    }
  };

  // Handle SNMP GET-NEXT
  const executeSnmpGetNext = async () => {
    if (!selectedDevice) return;
    setGetResults({ status: 'IDLE' });
    try {
      const res = await fetch('/api/snmp/getnext', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIp: selectedDevice.ip,
          oid: getQueryOid,
        }),
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        setGetResults({
          status: 'SUCCESS',
          oid: data.oid,
          name: data.name,
          type: data.type,
          value: data.value,
          description: data.description,
        });
        // Auto-update query OID to allow consecutive GET-NEXT walk clicking!
        setGetQueryOid(data.oid);
      } else {
        setGetResults({
          status: 'ERROR',
          errorDetail: data.error,
        });
      }
      fetchTrapsAndLogs();
    } catch (e) {
      setGetResults({
        status: 'ERROR',
        errorDetail: 'Échec de la transaction GET-NEXT.',
      });
    }
  };

  // Handle SNMP SET
  const executeSnmpSet = async () => {
    if (!selectedDevice) return;
    setSetResults({ status: 'IDLE' });
    try {
      const res = await fetch('/api/snmp/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIp: selectedDevice.ip,
          community: setQueryCommunity,
          oid: setQueryOid,
          valValue: setQueryValue,
        }),
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        setSetResults({
          status: 'SUCCESS',
          oid: data.oid,
          name: data.name,
          type: data.type,
          value: data.value,
          description: data.description,
        });
        // Refresh active device names in inventory
        fetchDevices(true);
      } else {
        setSetResults({
          status: 'ERROR',
          errorDetail: data.error,
        });
      }
      fetchTrapsAndLogs();
    } catch (e) {
      setSetResults({
        status: 'ERROR',
        errorDetail: 'Impossible d\'écrire la variable SNMP via l\'agent.',
      });
    }
  };

  // Handle SNMP WALK
  const executeSnmpWalk = async () => {
    if (!selectedDevice) return;
    setWalkLoading(true);
    setWalkResults([]);
    setWalkStats({ durationMs: 0, status: 'IDLE', errorDetail: '' });
    
    const startTime = performance.now();
    try {
      const res = await fetch('/api/snmp/walk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIp: selectedDevice.ip,
          baseOid: walkBaseOid,
        }),
      });
      const data = await res.json();
      const endTime = performance.now();
      
      if (data.status === 'SUCCESS') {
        setWalkResults(data.results);
        setWalkStats({
          durationMs: Math.round(endTime - startTime),
          status: 'SUCCESS',
          errorDetail: '',
        });
      } else {
        setWalkStats({
          durationMs: Math.round(endTime - startTime),
          status: 'ERROR',
          errorDetail: data.error,
        });
      }
      fetchTrapsAndLogs();
    } catch (e) {
      setWalkStats({
        durationMs: 0,
        status: 'ERROR',
        errorDetail: 'Dépassement de délai (timeout) réseau - Walk échoué.',
      });
    } finally {
      setWalkLoading(false);
    }
  };

  // Handle TRAP simulation
  const simulateTrap = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/snmp/traps/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceIp: trapSimDeviceIp,
          trapType: trapSimType,
          severity: trapSimSeverity,
          message: trapSimMsg || `Alerte simulée de type ${trapSimType}`,
          customOid: trapSimCustomOid,
          customVal: trapSimCustomVal,
        }),
      });
      if (res.ok) {
        // Trigger alert effect
        fetchTrapsAndLogs();
        // Reset form inputs
        setTrapSimMsg('');
      }
    } catch (e) {
      console.error('Erreur d\'émission de trap simulé:', e);
    }
  };

  // Save New custom device (for local environment inventory validation)
  const saveNewDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDevName || !newDevIp) return;
    try {
      const res = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newDevName,
          ip: newDevIp,
          role: newDevRole,
          snmpVersion: newDevVersion,
          communityRead: newDevReadComm,
          communityWrite: newDevWriteComm,
          port: newDevPort,
          description: newDevDesc,
        }),
      });
      if (res.ok) {
        fetchDevices();
        setShowAddDeviceModal(false);
        // Reset inputs
        setNewDevName('');
        setNewDevIp('');
        setNewDevDesc('');
      }
    } catch (e) {
      console.error('Création équipement échouée:', e);
    }
  };

  // System environment reset to standard default baseline
  const resetSystem = async () => {
    if (!confirm('Voulez-vous restaurer les données initiales du laboratoire SNMP ?')) return;
    try {
      const res = await fetch('/api/system/reset', { method: 'POST' });
      if (res.ok) {
        fetchDevices();
        fetchTrapsAndLogs();
        setGetResults({ status: 'IDLE' });
        setSetResults({ status: 'IDLE' });
        setWalkResults([]);
        alert('Environnement de supervision réinitialisé.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Compute stats for header visual metrics
  const onlineCount = devices.filter(d => d.status === 'online').length;
  const warningCount = devices.filter(d => d.status === 'warning').length;
  const offlineCount = devices.filter(d => d.status === 'offline').length;
  const criticalTraps = traps.filter(t => t.severity === 'critical').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col antialiased font-sans">
      
      {/* Upper Technical Border decor */}
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-sky-500 to-indigo-800"></div>

      {/* Main navigation Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Title Brand with human label */}
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100">
                <Network className="h-5.5 w-5.5" />
              </div>
              <div>
                <span className="font-mono text-[10px] tracking-wider text-indigo-600 font-bold uppercase block -mb-0.5">
                  {t("Console de Supervision", "Supervision Console")}
                </span>
                <h1 className="text-lg font-bold text-slate-950 font-sans tracking-tight">
                  {t("SNMP Network Manager", "SNMP Network Manager")}
                </h1>
              </div>
            </div>

            {/* Quick action buttons, Language toggle & Theme toggle */}
            <div className="flex items-center gap-3 font-mono text-xs">
              <div className="hidden sm:flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${autoRefresh ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${autoRefresh ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </span>
                <span>{t("Rafraîchissement", "Refresh")} {autoRefresh ? t("Actif", "Active") : t("Pause", "Paused")}</span>
                <button 
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className="ml-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-800"
                >
                  [{autoRefresh ? t('Arrêter', 'Stop') : t('Démarrer', 'Start')}]
                </button>
              </div>

              <button 
                onClick={resetSystem}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border border-slate-200 text-slate-700 font-sans font-medium rounded-lg transition"
                title={t("Restaurer l'état initial des MIBs", "Restore initial MIB states")}
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden xs:inline">{t("Réinitialiser", "Reset")}</span>
              </button>

              {/* Language Selector block */}
              <div className="flex bg-slate-100 border border-slate-200 rounded-lg p-0.5" title={t("Changer la langue", "Change language")}>
                <button
                  onClick={() => setLang('fr')}
                  className={`px-2 py-1 text-[9px] font-bold rounded-md transition ${
                    lang === 'fr' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  FR
                </button>
                <button
                  onClick={() => setLang('en')}
                  className={`px-2 py-1 text-[9px] font-bold rounded-md transition ${
                    lang === 'en' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Theme Selector button */}
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="flex items-center justify-center h-8.5 w-8.5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border border-slate-200 text-slate-700 rounded-lg transition"
                title={t("Changer le thème (Jour / Nuit)", "Toggle theme (Light / Dark)")}
              >
                {isDarkMode ? <Sun className="h-4 w-4 text-amber-500 animate-spin-slow" /> : <Moon className="h-4 w-4 text-indigo-600" />}
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Stats KPI Overview Ribbon */}
      <section className="bg-slate-900 text-slate-100 py-3.5 border-b border-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-5 gap-4">
          
          <div className="border-r border-slate-800 pr-4">
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Statut Supervision</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <p className="text-sm font-semibold text-slate-100">Simulateur Actif</p>
            </div>
          </div>

          <div className="border-r border-slate-800 px-4">
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Hôtes Supervisés</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-xl font-bold text-white">{devices.length}</p>
              <div className="text-[10px] text-slate-400">
                <span className="text-emerald-400">{onlineCount} OK</span> • <span className="text-amber-400">{warningCount} Attn</span> • <span className="text-rose-400">{offlineCount} Off</span>
              </div>
            </div>
          </div>

          <div className="border-r border-slate-800 px-4">
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Alertes Trap Critiques</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`h-2.5 w-2.5 rounded-full ${criticalTraps > 0 ? 'bg-rose-500 animate-bounce' : 'bg-slate-600'}`}></span>
              <p className="text-lg font-bold text-white">{criticalTraps}</p>
              <span className="text-[10px] text-slate-400">alertes actives</span>
            </div>
          </div>

          <div className="border-r border-slate-800 px-4">
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Requêtes Traitées</span>
            <p className="text-lg font-bold text-indigo-400 mt-0.5">{logs.length} requêtes</p>
          </div>

          <div className="px-4">
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Délai Réponse Moyen</span>
            <p className="text-lg font-bold text-sky-400 mt-0.5 font-mono">~ 18 ms</p>
          </div>

        </div>
      </section>

      {/* Main UI Container */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 overflow-x-auto bg-white rounded-xl p-1 border shadow-sm">
          <button
            onClick={() => setActiveTab('welcome')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'welcome'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Compass className="h-4 w-4 text-emerald-500" />
            {t("Accueil Général", "General Welcome")}
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Activity className="h-4 w-4" />
            {t("Tableau de Bord & Métriques", "Dashboard & Metrics")}
          </button>
          
          <button
            onClick={() => {
              setActiveTab('get-set');
              if (devices.length > 0 && !selectedDevice) {
                setSelectedDevice(devices[0]);
              }
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'get-set'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t("Interrogation (GET / SET)", "Unitary Query (GET / SET)")}
          </button>

          <button
            onClick={() => {
              setActiveTab('walk');
              if (devices.length > 0 && !selectedDevice) {
                setSelectedDevice(devices[0]);
              }
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'walk'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Terminal className="h-4 w-4" />
            {t("Explorateur (SNMP WALK)", "Explorer (SNMP WALK)")}
          </button>

          <button
            onClick={() => setActiveTab('traps')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition relative whitespace-nowrap ${
              activeTab === 'traps'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BellRing className="h-4 w-4" />
            {t("Console TRAPs & Simulation", "Trap Console & Simulation")}
            {traps.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-bold rounded-full text-[10px] px-1.5 py-0.5 border-2 border-slate-50 scale-90">
                {traps.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('dictionary')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap ${
              activeTab === 'dictionary'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            {t("Dictionnaire OID MIB-II", "OID MIB-II Dictionary")}
          </button>
        </div>

        {/* --- TAB 0: ACCUEIL GENERAL & LOGO --- */}
        {activeTab === 'welcome' && (
          <div className="space-y-8 animate-fade-in">
            {/* Banner Hero Portal with dynamic geometric aesthetics */}
            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-center gap-8">
              
              {/* Background Geometric Grid Element */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35 pointer-events-none"></div>
              
              {/* Large dynamic Brand Logo */}
              <div className="relative z-10 flex-shrink-0 flex items-center justify-center">
                <div className="absolute -inset-1.5 bg-gradient-to-tr from-sky-400 to-indigo-600 rounded-3xl blur-md opacity-40 animate-pulse animate-duration-2000"></div>
                <div className="relative h-32 w-32 rounded-2xl bg-slate-900 border-2 border-slate-800 flex items-center justify-center text-white shadow-xl overflow-hidden">
                  {/* Glowing Grid Web SVG icon inside */}
                  <svg viewBox="0 0 100 100" className="h-24 w-24">
                    {/* Background lines */}
                    <line x1="50" y1="15" x2="15" y2="50" stroke="#334155" strokeWidth="1.5" />
                    <line x1="50" y1="15" x2="85" y2="50" stroke="#334155" strokeWidth="1.5" />
                    <line x1="15" y1="50" x2="35" y2="85" stroke="#334155" strokeWidth="1.5" />
                    <line x1="85" y1="50" x2="65" y2="85" stroke="#334155" strokeWidth="1.5" />
                    <line x1="35" y1="85" x2="65" y2="85" stroke="#334155" strokeWidth="1.5" />
                    <line x1="50" y1="15" x2="50" y2="85" stroke="#334155" strokeWidth="1.5" strokeDasharray="3,3" />
                    <line x1="15" y1="50" x2="85" y2="50" stroke="#334155" strokeWidth="1.5" strokeDasharray="3,3" />
                    
                    {/* Extra structural connections */}
                    <line x1="50" y1="50" x2="50" y2="15" stroke="#38bdf8" strokeWidth="2" />
                    <line x1="50" y1="50" x2="15" y2="50" stroke="#38bdf8" strokeWidth="2" />
                    <line x1="50" y1="50" x2="85" y2="50" stroke="#38bdf8" strokeWidth="2" />
                    <line x1="50" y1="50" x2="35" y2="85" stroke="#38bdf8" strokeWidth="2" />
                    <line x1="50" y1="50" x2="65" y2="85" stroke="#38bdf8" strokeWidth="2" />
                    
                    {/* Nodes (Glowing LED points) */}
                    <circle cx="50" cy="15" r="4.5" className="fill-sky-400" />
                    <circle cx="15" cy="50" r="4.5" className="fill-indigo-505" />
                    <circle cx="85" cy="50" r="4.5" className="fill-sky-300" />
                    <circle cx="35" cy="85" r="4.5" className="fill-emerald-400" />
                    <circle cx="65" cy="85" r="4.5" className="fill-teal-400" />
                    <circle cx="50" cy="50" r="4.5" className="fill-white" />
                  </svg>
                </div>
              </div>

              {/* Text content details */}
              <div className="relative z-10 flex-1 text-center md:text-left space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-850 border border-indigo-100 font-mono">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  {t("SYSTÈME OPÉRATIONNEL", "OPERATING SYSTEM")} • v2.4.0
                </span>
                
                <h2 className="text-3xl font-extrabold text-slate-950 font-sans tracking-tight">
                  SNMP-Vision Network Suite
                </h2>
                
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                  {t(
                    "Bienvenue dans l'environnement d'administration et de supervision réseau professionnelle. Notre console de contrôle unifiée communique avec des agents actifs locaux pour vous offrir une visualisation complète de l'infrastructure réseau en temps réel via le protocole d'échange SNMP.",
                    "Welcome to the professional network administration and monitoring suite. Our unified control console communicates with active simulated local agents to give you full real-time network infrastructure insight via SNMP standard exchanges."
                  )}
                </p>

                <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-4 text-xs font-mono text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5 text-sky-500" />
                    <span>{t("Hôtes actifs :", "Active hosts:")} <strong className="text-slate-200">{devices.length}</strong></span>
                  </div>
                  <div className="h-4 w-px bg-slate-200"></div>
                  <div className="flex items-center gap-1.5">
                    <BellRing className="h-3.5 w-3.5 text-amber-500" />
                    <span>{t("Traps capturés :", "Traps captured:")} <strong className="text-slate-200">{traps.length}</strong></span>
                  </div>
                  <div className="h-4 w-px bg-slate-200"></div>
                  <div className="flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{t("Fréquence d'actualisation :", "Update frequency:")} <strong className="text-slate-200">{t("5 sec", "5s")}</strong></span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick launcher action grid */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider font-mono">
                {t("Modules d'Administration Disponibles", "Available Administration Modules")}
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* Core Dashboard Card */}
                <div 
                  onClick={() => setActiveTab('dashboard')}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:border-indigo-400 hover:shadow-md cursor-pointer transition duration-250 flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition duration-200">
                      <Activity className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                      {t("Tableau de Bord & Métriques", "Dashboard & Metrics")}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        "Lisez l'inventaire complet des routeurs et commutateurs, inspectez graphiquement le taux d'utilisation CPU/RAM à chaud, et comparez la bande passante transitant sur les interfaces.",
                        "View the complete list of routers and switches, inspect CPU/RAM utilization charts in real-time, and compare active bandwidth across interfaces."
                      )}
                    </p>
                  </div>
                  <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                    <span>{t("Lancer le module", "Launch module")}</span>
                    <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>

                {/* GET SET REQUESTS CARD */}
                <div 
                  onClick={() => {
                    setActiveTab('get-set');
                    if (devices.length > 0 && !selectedDevice) {
                      setSelectedDevice(devices[0]);
                    }
                  }}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:border-indigo-400 hover:shadow-md cursor-pointer transition duration-250 flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition duration-200">
                      <SlidersHorizontal className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                      {t("Requêtes SNMP GET / SET", "SNMP GET / SET Queries")}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        "Effectuez des requêtes d'interrogation unitaire (GET) de MIB complexes ou appliquez des changements d'configuration système à distance (SET) comme modifier le nom sysName.",
                        "Perform individual SNMP GET requests to query complex MIB values or apply remote system configuration changes (SET) like modifying the equipment sysName."
                      )}
                    </p>
                  </div>
                  <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                    <span>{t("Lancer le module", "Launch module")}</span>
                    <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>

                {/* SNMP WALK EXP CARD */}
                <div 
                  onClick={() => {
                    setActiveTab('walk');
                    if (devices.length > 0 && !selectedDevice) {
                      setSelectedDevice(devices[0]);
                    }
                  }}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:border-indigo-400 hover:shadow-md cursor-pointer transition duration-250 flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition duration-200">
                      <Terminal className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                      {t("Explorateur SNMP WALK", "SNMP WALK Explorer")}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        "Parcourez itérativement l'intégralité du sous-arbre d'un équipement à partir d'un OID de base pour lister les valeurs, types ASN.1 et variables de MIB rattachées.",
                        "Iteratively traverse a device's entire OID subtree from a base object prefix to display structural ASN.1 types and registered MIB properties."
                      )}
                    </p>
                  </div>
                  <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                    <span>{t("Lancer le module", "Launch module")}</span>
                    <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>

                {/* TRAP MONITOR CARD */}
                <div 
                  onClick={() => setActiveTab('traps')}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:border-indigo-400 hover:shadow-md cursor-pointer transition duration-250 flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition duration-200">
                      <BellRing className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                      {t("Intercepteur de TRAPs", "SNMP TRAP Interceptor")}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        "Surveillez les alarmes instantanées transmises par les agents locaux et programmez des faux paquets asynchrones (LinkDown, intrusions ou coupures d'électricité) pour tester la captures immédiate.",
                        "Monitor real-time asynchronous alarms transmitted by agents and simulate custom events (LinkDown, authentication failures, power dropouts) to test captures instantly."
                      )}
                    </p>
                  </div>
                  <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                    <span>{t("Lancer le module", "Launch module")}</span>
                    <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>

                {/* MIB DICTIONARY CARD */}
                <div 
                  onClick={() => setActiveTab('dictionary')}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:border-indigo-400 hover:shadow-md cursor-pointer transition duration-250 flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition duration-200">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                      {t("Dictionnaire OID MIB-II", "OID MIB-II Dictionary")}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        "Recherchez et apprenez la signification technique des OID standards de l'IETF définis dans la MIB-II pour configurer proprement vos scripts de monitoring.",
                        "Search and learn the technical definitions of standard IETF MIB-II OIDs to safely configure your monitoring and alerting systems."
                      )}
                    </p>
                  </div>
                  <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-750">
                    <span>{t("Lancer le module", "Launch module")}</span>
                    <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>

                {/* RFC / TECHNICAL PROTOCOL SPECS CARD */}
                <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-slate-100 rounded-xl border border-slate-850 p-6 shadow-xs flex flex-col justify-between">
                  <div className="space-y-3">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-sky-450 font-mono">
                      {t("Norme Standard IETF", "Standard IETF Norm")}
                    </span>
                    <h4 className="font-bold text-white tracking-tight">
                      {t("Concepts Clés SNMP", "Key SNMP Concepts")}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        "SNMP repose sur un modèle Manager-Agent. Le Manager écoute sur le port UDP 162 (TRAPs) et interroge l'Agent qui écoute sur le port UDP 161 (GET/SET) en consultant sa base de données d'informations hiérarchisée appelée MIB.",
                        "SNMP is built on a Manager-Agent model. The Manager listens on UDP port 162 (TRAPs) and queries the active Agent listening on UDP port 161 (GET/SET) referencing their hierarchical MIB architecture."
                      )}
                    </p>
                  </div>
                  <div className="pt-4 text-[10px] text-sky-400 font-mono">
                    IETF RFC 1157 / RFC 1213 standards
                  </div>
                </div>

              </div>
            </div>

            {/* Quick overview layout block */}
            <div className="bg-slate-900 border border-slate-950 rounded-2xl p-6 text-slate-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="font-bold font-sans text-sm">{t("Prise en Main Rapide", "Quick Start Guide")}</h4>
                  <p className="text-xs text-slate-400">
                    {t(
                      "Pour démarrer, nous vous suggérons de consulter le Tableau de Bord & Métriques pour voir vos équipements simulés déjà en ligne.",
                      "To get started, we recommend browsing the Dashboard & Metrics view to interact with your simulated devices already online."
                    )}
                  </p>
                </div>
                <button 
                  onClick={() => setActiveTab('dashboard')}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition duration-150 whitespace-nowrap self-start md:self-auto shadow-lg"
                >
                  {t("Accéder au Tableau de Bord", "Go to Dashboard")}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* --- TAB 1: TABLEAU DE BORD --- */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Top row: Device inventory and state controls */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Equipment Cards Inventory */}
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Database className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-bold text-slate-900">Inventaire Réseau & Équipements</h3>
                  </div>
                  <button 
                    onClick={() => setShowAddDeviceModal(true)}
                    className="flex items-center gap-1.5 text-xs text-indigo-700 font-semibold bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Ajouter l'hôte
                  </button>
                </div>

                {loadingDevices ? (
                  <div className="py-12 text-center text-sm text-slate-500">Chargement des équipements...</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {devices.map((dev) => (
                      <div 
                        key={dev.id} 
                        className={`p-4 rounded-xl border transition relative flex flex-col justify-between ${
                          selectedMetricDevice?.id === dev.id 
                            ? 'border-indigo-500 bg-indigo-50/20 shadow-md shadow-indigo-50' 
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/40 bg-white'
                        }`}
                      >
                        {/* Inner technical role badge */}
                        <div className="flex justify-between items-start mb-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                            dev.role === 'router' ? 'bg-sky-100 text-sky-800' :
                            dev.role === 'switch' ? 'bg-teal-100 text-teal-800' :
                            dev.role === 'server' ? 'bg-indigo-100 text-indigo-800' :
                            dev.role === 'firewall' ? 'bg-emerald-100 text-emerald-800' :
                            'bg-violet-100 text-violet-800'
                          }`}>
                            {dev.role}
                          </span>
                          
                          {/* Live Status indicator button to toggle state */}
                          <button
                            onClick={() => toggleDeviceStatus(dev)}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium font-mono transition ${
                              dev.status === 'online' ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200' :
                              dev.status === 'warning' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200' :
                              'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
                            }`}
                            title="Cliquez pour simuler une panne ou un rétablissement"
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${dev.status === 'online' ? 'bg-emerald-500' : dev.status === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                            {dev.status.toUpperCase()}
                          </button>
                        </div>

                        {/* Title and IP */}
                        <div className="mb-3">
                          <h4 className="font-bold text-slate-900 text-sm leading-snug line-clamp-1">{dev.name}</h4>
                          <p className="text-xs font-mono text-slate-500 mt-0.5">{dev.ip}:{dev.port}</p>
                        </div>

                        {/* Description content */}
                        <p className="text-xs text-slate-500 line-clamp-2 min-h-8 mb-4">{dev.description}</p>

                        <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 mt-auto">
                          <div className="text-[10px] text-slate-400 font-mono">
                            Ver: <span className="text-slate-700 font-semibold">{dev.snmpVersion}</span> | Comm: <span className="text-slate-700 font-semibold">{dev.communityRead}</span>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedMetricDevice(dev);
                              setSelectedDevice(dev); // share selection to GET/SET tabs too
                            }}
                            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md transition ${
                              selectedMetricDevice?.id === dev.id
                                ? 'bg-indigo-600 text-white'
                                : 'text-indigo-600 hover:bg-indigo-50'
                            }`}
                          >
                            <TrendingUp className="h-3.5 w-3.5" />
                            Métriques
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Simulation Playground controller */}
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                <div className="pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-bold text-slate-900">Contrôle Réseau & Pannes</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Simulez des dysfonctionnements sur les liaisons locales pour tester les alarmes SNMP.</p>
                </div>

                <div className="space-y-4 flex-grow">
                  {selectedMetricDevice && (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-2.5">
                      <p className="text-xs font-bold text-slate-700 uppercase font-mono">Cible Active : {selectedMetricDevice.name}</p>
                      
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600">Adresse IP de liaison :</span>
                        <span className="font-mono bg-white px-1.5 py-0.5 border border-slate-200 rounded text-slate-800 font-medium">{selectedMetricDevice.ip}</span>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600">État de liaison commuté :</span>
                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${selectedMetricDevice.status === 'online' ? 'bg-emerald-150 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {selectedMetricDevice.status === 'online' ? 'Ligne connectée' : 'Lien en panne (Offline)'}
                        </span>
                      </div>
                      
                      <div className="pt-2 text-center">
                        <button
                          onClick={() => toggleDeviceStatus(selectedMetricDevice)}
                          className={`w-full py-1.5 px-3 rounded text-xs font-semibold font-mono flex items-center justify-center gap-1.5 transition ${
                            selectedMetricDevice.status === 'online'
                              ? 'bg-rose-600 hover:bg-rose-700 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {selectedMetricDevice.status === 'online' ? (
                            <>
                              <WifiOff className="h-3.5 w-3.5" />
                              Forcer Coupure de Lien (Simulée)
                            </>
                          ) : (
                            <>
                              <Wifi className="h-3.5 w-3.5" />
                              Rétablir Liaison Directe
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="rounded-lg border border-slate-200 p-3 bg-indigo-50/40 text-xs text-indigo-950 space-y-1.5">
                    <div className="flex gap-1.5 items-center font-bold">
                      <HelpCircle className="h-4 w-4 text-indigo-600" />
                      Comment tester le lab ?
                    </div>
                    <ul className="list-decimal list-inside pl-1 text-[11px] leading-relaxed space-y-1 text-slate-700">
                      <li>Basculez un équipement sur <strong className="text-rose-600">OFFLINE</strong>.</li>
                      <li>Allez dans l'onglet des requêtes <strong className="text-indigo-700">GET/SET</strong>.</li>
                      <li>Faites un SNMP GET. Admirez le timeout packet ASN.1 renvoyé !</li>
                      <li>Consultez l'onglet <strong className="text-indigo-700">TRAPs</strong> pour voir l'alerte d'interface LinkDown d'urgence générée instantanément.</li>
                    </ul>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 text-[10px] text-slate-400 font-mono text-center">
                  Supervision locale • Port Ingress : 3000
                </div>

              </div>
            </div>

            {/* Middle row: Advanced Recharts Performance Visualizers */}
            {selectedMetricDevice && (
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-6">
                
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-indigo-600" />
                    <div>
                      <h3 className="font-bold text-slate-900">Métriques de Télémétrie & Supervision Locale</h3>
                      <p className="text-xs text-slate-500">Données issues des variables MIB récoltées en polling régulier sur : <strong>{selectedMetricDevice.name}</strong> ({selectedMetricDevice.ip})</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => fetchMetrics(selectedMetricDevice.id)}
                    className="p-1 px-2 hover:bg-slate-100 active:bg-slate-200 rounded text-xs font-mono flex items-center gap-1 border border-slate-200 text-slate-600"
                  >
                    <RefreshCw className="h-3 w-3 animate-spin duration-1000" />
                    Actualiser
                  </button>
                </div>

                {loadingMetrics ? (
                  <div className="py-24 text-center text-sm text-slate-500">Mise à jour des graphiques SNMP...</div>
                ) : metricsData.length === 0 ? (
                  <div className="py-24 text-center text-sm text-slate-500 font-mono">Aucun point de mesure SNMP présent pour ce terminal.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Chart 1: CPU & RAM utilization */}
                    <div className="space-y-2 p-4 bg-slate-50 border border-slate-150 rounded-xl">
                      <div className="flex justify-between items-center px-1">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1 uppercase">
                          <Cpu className="h-4 w-4 text-slate-600" />
                          Charge CPU & Mémoire Vive
                        </span>
                        <span className="text-[10px] text-indigo-600 font-mono font-bold bg-white px-2 py-0.5 border border-slate-200 rounded shadow-xs">
                          MIB hrMemorySize / fgCpu
                        </span>
                      </div>
                      
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={metricsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#06B6D4" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="timestamp" stroke="#64748B" style={{ fontSize: 10 }} />
                            <YAxis domain={[0, 100]} stroke="#64748B" style={{ fontSize: 10 }} unit="%" />
                            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Area type="monotone" dataKey="cpu" name="Charge CPU" stroke="#4F46E5" fillOpacity={1} fill="url(#colorCpu)" strokeWidth={2.5} />
                            <Area type="monotone" dataKey="memory" name="RAM Utilisée" stroke="#06B6D4" fillOpacity={1} fill="url(#colorRam)" strokeWidth={2.5} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Chart 2: Port Traffic metrics */}
                    <div className="space-y-2 p-4 bg-slate-50 border border-slate-150 rounded-xl">
                      <div className="flex justify-between items-center px-1">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1 uppercase">
                          <TrendingUp className="h-4 w-4 text-emerald-600" />
                          Trame de Trafic Gigabit (ifIn/ifOut)
                        </span>
                        <span className="text-[10px] text-emerald-700 font-mono font-bold bg-white px-2 py-0.5 border border-slate-200 rounded shadow-xs">
                          MIB Counter32 ifInOctets
                        </span>
                      </div>

                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={metricsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="timestamp" stroke="#64748B" style={{ fontSize: 10 }} />
                            <YAxis stroke="#64748B" style={{ fontSize: 10 }} unit=" Mb" />
                            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Line type="monotone" dataKey="bandwidthIn" name="Débit Entrant (Mbps)" stroke="#10B981" strokeWidth={2.5} activeDot={{ r: 6 }} dot={{ r: 3 }} />
                            <Line type="monotone" dataKey="bandwidthOut" name="Débit Sortant (Mbps)" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 3 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Chart 3: Latency & Packet Loss indicators */}
                    <div className="space-y-2 p-4 bg-slate-50 border border-slate-150 rounded-xl md:col-span-2">
                      <div className="flex justify-between items-center px-1">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1 uppercase">
                          <Sliders className="h-4 w-4 text-pink-500" />
                          Gigue Réseau & Perte de Paquets ICMP (Ping)
                        </span>
                        <span className="text-[10px] text-pink-700 font-mono font-bold bg-white px-2 py-0.5 border border-slate-200 rounded shadow-xs">
                          Ping polling actif
                        </span>
                      </div>

                      <div className="h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={metricsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="timestamp" stroke="#64748B" style={{ fontSize: 10 }} />
                            <YAxis stroke="#64748B" style={{ fontSize: 10 }} unit=" ms" />
                            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Line type="monotone" dataKey="ping" name="Temps de réponse ping (ms)" stroke="#EC4899" strokeWidth={2} dot={{ r: 2 }} />
                            <Line type="monotone" dataKey="packetLoss" name="Pertes de Paquets (%)" stroke="#EF4444" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}

            {/* Bottom row: Request Logger History stream */}
            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <Terminal className="h-5 w-5 text-indigo-600" />
                  <h3 className="font-bold text-slate-900">Journal d'interrogation du superviseur local (SNMP Engine Log)</h3>
                </div>
                <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 font-semibold font-mono text-[10px] rounded border border-indigo-100 uppercase">
                  Audits de sécurité SNMP actés
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
                    <tr>
                      <th className="p-3">Horodatage</th>
                      <th className="p-3">Hôte cible</th>
                      <th className="p-3">Type Requête</th>
                      <th className="p-3">OID visé</th>
                      <th className="p-3">Résultat Réseau</th>
                      <th className="p-3">Valeur / Explication de l'exception</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 font-sans italic">Aucun log d'interrogation historisé. Lancez des commandes !</td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/50">
                          <td className="p-3 text-[10px] text-slate-400 whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</td>
                          <td className="p-3 font-semibold text-slate-800">{log.deviceIp}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              log.type === 'GET' ? 'bg-sky-50 text-sky-700 border border-sky-200' :
                              log.type === 'GET-NEXT' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' :
                              log.type === 'SET' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              'bg-purple-50 text-purple-700 border border-purple-200'
                            }`}>
                              {log.type}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500 max-w-xs truncate" title={log.oid}>{log.oid}</td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1 font-bold ${log.status === 'SUCCESS' ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {log.status === 'SUCCESS' ? (
                                <><CheckCircle2 className="h-3 w-3" /> NoError (0)</>
                              ) : (
                                <><AlertTriangle className="h-3 w-3" /> Excep (err)</>
                              )}
                            </span>
                          </td>
                          <td className="p-3 text-slate-800 max-w-sm font-sans truncate" title={log.responseValue || log.errorDetail}>
                            {log.status === 'SUCCESS' ? (
                              <span className="bg-slate-100 px-1.5 py-0.5 border border-slate-200 rounded font-mono text-indigo-700 text-xs">
                                [{log.responseType}]: {log.responseValue}
                              </span>
                            ) : (
                              <span className="text-rose-600 italic font-sans">{log.errorDetail}</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* --- TAB 2: SNMP GET / GET-NEXT / SET --- */}
        {activeTab === 'get-set' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            
            {/* Left Hand: Controls Form */}
            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-6 lg:col-span-1">
              
              <div className="pb-3 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-base">Requêtes SNMP Actives</h3>
                <p className="text-xs text-slate-500 mt-1">Interrogez l'agent réseau ou modifiez ses variables système via la commande SET.</p>
              </div>

              {/* Target Device Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block uppercase font-mono">1. Sélectionner l'hôte cible</label>
                <select
                  value={selectedDevice?.id || ''}
                  onChange={(e) => {
                    const dev = devices.find(d => d.id === e.target.value);
                    if (dev) setSelectedDevice(dev);
                  }}
                  className="w-full text-xs rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500 font-sans"
                >
                  {devices.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.ip})
                    </option>
                  ))}
                </select>
                {selectedDevice && (
                  <div className="flex justify-between p-2 rounded bg-slate-50 text-[10px] text-slate-500 font-mono">
                    <span>État de l'hôte :</span>
                    <span className={`font-bold ${selectedDevice.status === 'online' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {selectedDevice.status.toUpperCase()}
                    </span>
                  </div>
                )}
              </div>

              {/* SNMP Version & Read Community Settings */}
              <div className="p-3.5 bg-slate-50 border border-slate-150 rounded-lg space-y-4">
                <span className="text-[10px] font-bold text-slate-500 uppercase block font-mono">Paramètres du paquet SNMP brut</span>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-600 block">SNMP Version</label>
                    <select
                      value={getQueryVersion}
                      onChange={(e) => setGetQueryVersion(e.target.value as any)}
                      className="w-full text-xs rounded bg-white p-1.5 border border-slate-200 outline-none"
                    >
                      <option value="v1">v1</option>
                      <option value="v2c">v2c (Recommandé)</option>
                      <option value="v3">v3 (Sécurisé)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-600 block">Port SNMP Agent</label>
                    <input
                      type="number"
                      value={selectedDevice?.port || 161}
                      disabled
                      className="w-full text-xs rounded bg-slate-100 p-1.5 border border-slate-200 cursor-not-allowed text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-600 block">Read Community</label>
                    <input
                      type="text"
                      value={getQueryCommunity}
                      onChange={(e) => setGetQueryCommunity(e.target.value)}
                      className="w-full text-xs rounded bg-white p-1.5 border border-slate-200 outline-none font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-600 block">Write Community</label>
                    <input
                      type="text"
                      value={setQueryCommunity}
                      onChange={(e) => setSetQueryCommunity(e.target.value)}
                      className="w-full text-xs rounded bg-white p-1.5 border border-slate-200 outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* SNMP GET / GET-NEXT Panel */}
              <div className="space-y-3.5 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-700 block uppercase font-mono">2. OID à interroger (GET/GET-NEXT)</label>
                    <span className="text-[10px] text-indigo-700 italic font-mono bg-indigo-50 px-1.5 py-0.5 rounded">Scalaire .0 requis</span>
                  </div>
                  
                  <input
                    type="text"
                    value={getQueryOid}
                    onChange={(e) => setGetQueryOid(e.target.value)}
                    placeholder="Saisissez un OID ou choisissez un raccourci"
                    className="w-full text-xs font-mono rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500 text-indigo-900"
                  />
                </div>

                {/* Standard OID helper pills */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block font-mono">Raccourcis OID de secours (MIB-II) :</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { l: 'sysDescr (Système)', o: '1.3.6.1.2.1.1.1.0' },
                      { l: 'sysUpTime (Uptime)', o: '1.3.6.1.2.1.1.3.0' },
                      { l: 'sysName (Nom)', o: '1.3.6.1.2.1.1.5.0' },
                      { l: 'sysLocation (Lieu)', o: '1.3.6.1.2.1.1.6.0' },
                      { l: 'ifNumber (Interfaces)', o: '1.3.6.1.2.1.2.1.0' },
                      { l: 'ifDescr.1 (WAN)', o: '1.3.6.1.2.1.2.2.1.2.1' },
                      { l: 'ifInOctets.1 (Entrée)', o: '1.3.6.1.2.1.2.2.1.10.1' },
                    ].map((btn, idx) => (
                      <button
                        key={idx}
                        onClick={() => setGetQueryOid(btn.o)}
                        className={`px-2 py-1 text-[10px] rounded font-mono border transition ${
                          getQueryOid === btn.o 
                            ? 'bg-slate-900 text-white border-slate-900' 
                            : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
                        }`}
                      >
                        {btn.l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* GET and GET-NEXT Action Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={executeSnmpGet}
                    className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    SNMP GET
                  </button>
                  <button
                    onClick={executeSnmpGetNext}
                    className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition shadow-md flex items-center justify-center gap-1.5"
                    title="Demander la valeur suivante de l'arbre MIB"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    SNMP GET-NEXT
                  </button>
                </div>
              </div>

              {/* SNMP SET Panel */}
              <div className="space-y-3.5 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4.5 w-4.5 text-amber-500" />
                  <span className="text-xs font-bold text-slate-700 uppercase font-mono">Modifier une variable (SNMP SET)</span>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 block font-mono">OID Cible</label>
                      <input
                        type="text"
                        value={setQueryOid}
                        onChange={(e) => setSetQueryOid(e.target.value)}
                        className="w-full text-xs font-mono rounded bg-white p-2 border border-slate-200 outline-none text-amber-900"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block font-mono">Valeur à inscrire</label>
                      <input
                        type="text"
                        value={setQueryValue}
                        onChange={(e) => setSetQueryValue(e.target.value)}
                        className="w-full text-xs rounded bg-white p-2 border border-slate-200 outline-none font-sans font-medium"
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic font-medium leading-normal">
                    *Raccourcis d'écritures autorisés : <strong>sysName</strong> (.1.3.6.1.2.1.1.5.0), <strong>sysContact</strong> (.1.3.6.1.2.1.1.4.0), <strong>sysLocation</strong> (.1.3.6.1.2.1.1.6.0). Nécessite l'utilisation de la communauté d'écriture configurée (e.g., <code>private</code> ou <code>secure_write</code>).
                  </p>

                  <button
                    onClick={executeSnmpSet}
                    className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg transition shadow-md shadow-amber-100 flex items-center justify-center gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Exécuter SNMP SET
                  </button>
                </div>
              </div>

            </div>

            {/* Right Hand: Response & Hex Decoding ASN.1 Packet Analyzer console */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Request Response view block */}
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="font-bold text-slate-900 text-base">Résultats du Traitement Réseau</h3>
                  <p className="text-xs text-slate-500 mt-1">Analyse des variables ASN.1 extraites de la trame de réponse de l'agent distant.</p>
                </div>

                {getResults.status === 'IDLE' && setResults.status === 'IDLE' && (
                  <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                    <div className="p-3 bg-slate-100 rounded-full text-slate-500">
                      <Terminal className="h-8 w-8" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">En attente de transaction SNMP</p>
                      <p className="text-xs text-slate-500">Choisissez un hôte, configurez un OID et cliquez sur SNMP GET ou SNMP SET.</p>
                    </div>
                  </div>
                )}

                {/* Display GET results */}
                {getResults.status !== 'IDLE' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase bg-sky-150 text-sky-800 border border-sky-300 font-bold px-2 py-0.5 rounded">
                        Action : INTERROGATION (GET)
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500 font-mono">Cible IP : {selectedDevice?.ip}</span>
                    </div>

                    {getResults.status === 'SUCCESS' ? (
                      <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-3">
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold block">OID de la variable lue</span>
                            <code className="text-sm text-indigo-800 font-mono font-bold select-all">{getResults.oid}</code>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold block">Nom Symbolique (MIB)</span>
                            <span className="text-sm text-slate-900 font-bold font-mono text-teal-700">{getResults.name || 'Inconnu (Hors MIB standard)'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold block">Description OID</span>
                            <p className="text-xs text-slate-600 font-sans leading-relaxed mt-0.5">{getResults.description || 'Spécification constructeur personnalisée'}</p>
                          </div>
                        </div>

                        <div className="bg-white border border-emerald-100 rounded-lg p-3.5 flex flex-col justify-between shadow-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase block">Type de Donnée ASN.1</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-mono font-bold inline-block mt-1">
                              {getResults.type}
                            </span>
                          </div>
                          <div className="mt-4 pt-4 border-t border-slate-100">
                            <span className="text-[10px] text-slate-400 font-mono uppercase block">Valeur Restituée</span>
                            <p className="text-base font-bold text-slate-950 font-mono overflow-x-auto mt-0.5 select-all leading-normal">
                              {getResults.value}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/30 flex gap-3.5 items-start">
                        <div className="p-2 bg-rose-100 text-rose-700 rounded-lg">
                          <XOctagon className="h-6 w-6" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-rose-950 text-sm">Échec de l'agent d'interrogation SNMP</h4>
                          <p className="text-xs text-rose-800 leading-normal">{getResults.errorDetail}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Display SET results if there are any */}
                {setResults.status !== 'IDLE' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase bg-amber-100 text-amber-850 border border-amber-300 font-bold px-2 py-0.5 rounded">
                        Action : CONFIGURATION (SET)
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500 font-mono">Cible IP : {selectedDevice?.ip}</span>
                    </div>

                    {setResults.status === 'SUCCESS' ? (
                      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/20 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-3">
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold block">Variable modifiée (OID)</span>
                            <code className="text-sm text-yellow-950 font-mono font-bold select-all">{setResults.oid}</code>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold block">Nom d'écriture</span>
                            <span className="text-sm font-bold font-mono text-teal-850">{setResults.name}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase font-bold block">Résulat de l'affectation</span>
                            <p className="text-xs text-slate-700 leading-relaxed mt-0.5">La valeur a été modifiée avec succès dans la base volatile MIB.</p>
                          </div>
                        </div>

                        <div className="bg-white border border-amber-150 rounded-lg p-3.5 flex flex-col justify-between shadow-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 font-mono uppercase block">Type ASN.1</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-850 font-mono font-bold inline-block mt-1">
                              {setResults.type}
                            </span>
                          </div>
                          <div className="mt-4 pt-4 border-t border-slate-100">
                            <span className="text-[10px] text-slate-400 font-mono uppercase block">Nouvelle Valeur Inscrite</span>
                            <p className="text-sm font-bold text-amber-950 font-mono overflow-x-auto mt-0.5">
                              {setResults.value}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl border border-rose-250 bg-rose-50/20 flex gap-3.5 items-start">
                        <div className="p-2 bg-rose-100 text-rose-700 rounded-lg">
                          <XOctagon className="h-6 w-6" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-rose-950 text-sm">Échec d'écritures SNMP SET</h4>
                          <p className="text-xs text-rose-800 leading-normal">{setResults.errorDetail}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* BER Hex representation packet analyzer */}
              <RawConsole
                command={getResults.status !== 'IDLE' ? (activeTab === 'get-set' ? 'GET' : 'GET-NEXT') : 'SET'}
                ip={selectedDevice?.ip || '10.0.0.1'}
                community={getResults.status !== 'IDLE' ? getQueryCommunity : setQueryCommunity}
                version={getQueryVersion}
                oid={getResults.status !== 'IDLE' ? getQueryOid : setQueryOid}
                responseValue={getResults.status === 'SUCCESS' ? String(getResults.value) : (setResults.status === 'SUCCESS' ? String(setResults.value) : undefined)}
                responseType={getResults.status === 'SUCCESS' ? getResults.type : (setResults.status === 'SUCCESS' ? setResults.type : undefined)}
                status={getResults.status !== 'IDLE' ? getResults.status : setResults.status}
                errorDetail={getResults.status === 'ERROR' ? getResults.errorDetail : setResults.errorDetail}
              />

            </div>

          </div>
        )}

        {/* --- TAB 3: SNMP WALK EXPLORER --- */}
        {activeTab === 'walk' && (
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-6">
            
            <div className="border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-900 text-base">Explorateur Récursif de l'arbre MIB (SNMP WALK)</h3>
              <p className="text-xs text-slate-500 mt-1">Parcoursez à la chaîne et de manière itérative l'ensemble des branches MIB à partir d'un OID racine spécifié.</p>
            </div>

            {/* Input & Options panel */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-slate-50 p-4 rounded-xl border border-slate-100">
              
              <div className="space-y-1.5 md:col-span-1">
                <label className="text-xs font-bold text-slate-700 block uppercase font-mono">Hôte cible à scanner :</label>
                <select
                  value={selectedDevice?.id || ''}
                  onChange={(e) => {
                    const dev = devices.find(d => d.id === e.target.value);
                    if (dev) setSelectedDevice(dev);
                  }}
                  className="w-full text-xs rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500"
                >
                  {devices.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.ip})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 block uppercase font-mono">OID de base (Racine du Walk) :</label>
                  <div className="flex gap-2">
                    <button onClick={() => setWalkBaseOid('1.3.6.1.2.1.1')} className="text-[10px] text-indigo-700 hover:underline">.system</button>
                    <button onClick={() => setWalkBaseOid('1.3.6.1.2.1.2')} className="text-[10px] text-indigo-700 hover:underline">.interfaces</button>
                    <button onClick={() => setWalkBaseOid('1.3.6.1.2.1')} className="text-[10px] text-indigo-700 hover:underline">.tous (MIB-II)</button>
                  </div>
                </div>
                <input
                  type="text"
                  value={walkBaseOid}
                  onChange={(e) => setWalkBaseOid(e.target.value)}
                  placeholder="Ex : 1.3.6.1.2.1.1"
                  className="w-full text-xs font-mono rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500 text-indigo-900"
                />
              </div>

              <div className="md:col-span-1">
                <button
                  disabled={walkLoading}
                  onClick={executeSnmpWalk}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-md shadow-indigo-150 flex items-center justify-center gap-1.5"
                >
                  {walkLoading ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Scannage MIB...
                    </>
                  ) : (
                    <>
                      <Compass className="h-4 w-4" />
                      Démarrer le Walk
                    </>
                  )}
                </button>
              </div>

            </div>

            {/* Quick Filter results */}
            {walkResults.length > 0 && (
              <div className="flex justify-between items-center gap-4 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-700">Scan accompli en {walkStats.durationMs}ms :</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">{walkResults.length} variables récupérées</span>
                </div>
                <div className="relative max-w-xs w-full">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={walkFilter}
                    onChange={(e) => setWalkFilter(e.target.value)}
                    placeholder="Filtrer par OID ou symbole..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>
            )}

            {walkStats.status === 'ERROR' && (
              <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/20 flex gap-3 text-rose-800">
                <AlertTriangle className="h-5 w-5 text-rose-600 flex-shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-rose-950">Exception d'exploration SNMP WALK</p>
                  <p className="mt-0.5">{walkStats.errorDetail}</p>
                </div>
              </div>
            )}

            {/* Grid list results */}
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-inner max-h-96 overflow-y-auto bg-slate-50/50">
              <table className="w-full text-left text-xs bg-white">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="p-3">OIDs Numériques</th>
                    <th className="p-3">Nom de MIB correspondant</th>
                    <th className="p-3">Type ASN.1</th>
                    <th className="p-3">Valeur Récupérée</th>
                    <th className="p-3">Description Fonctionnelle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 font-mono text-slate-600">
                  {walkResults.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-slate-400 font-sans italic">
                        L'arbre MIB est vide pour le moment. Cliquez sur "Démarrer le Walk" pour voir s'y déverser l'arbre complet de l'agent.
                      </td>
                    </tr>
                  ) : (
                    walkResults
                      .filter(node => {
                        if (!walkFilter) return true;
                        const f = walkFilter.toLowerCase();
                        return node.oid.includes(f) || node.name.toLowerCase().includes(f) || String(node.value).toLowerCase().includes(f);
                      })
                      .map((node, i) => (
                        <tr key={node.oid} className="hover:bg-slate-50/70 transition">
                          <td className="p-3 text-indigo-700 select-all font-semibold font-mono text-[11px]">{node.oid}</td>
                          <td className="p-3 text-teal-700 font-bold">{node.name}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 border border-slate-200 text-slate-800 font-bold">
                              {node.type}
                            </span>
                          </td>
                          <td className="p-3 text-slate-900 font-bold font-sans tracking-wide truncate max-w-sm" title={String(node.value)}>
                            {node.value}
                          </td>
                          <td className="p-3 text-slate-400 font-sans max-w-md truncate" title={node.description}>{node.description}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex gap-2.5 items-center p-3.5 bg-indigo-50 border border-indigo-100 rounded-lg text-[11px] text-indigo-950 font-sans">
              <span className="font-bold">Info Technique :</span>
              <p className="text-slate-700 leading-normal">
                le SNMP WALK n'est pas une commande spécifiée par la norme SNMP en couche protocolaire brute, mais une implémentation logicielle client (par ex. Net-SNMP <code>snmpwalk</code>). Il effectue une boucle de requêtes successives GET-NEXT jusqu'à ce que l'agent retourne un OID n'appartenant plus au sous-arbre racine configuré.
              </p>
            </div>

          </div>
        )}

        {/* --- TAB 4: TRAPs CONSOLE & MANUAL SIMULATION --- */}
        {activeTab === 'traps' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            
            {/* Left Hand: Program / Trigger test Traps */}
            <form onSubmit={simulateTrap} className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4 lg:col-span-1">
              
              <div className="pb-2 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-base">Émetteur de TRAPs de Test</h3>
                <p className="text-xs text-slate-500 mt-1">Simulez l'émission d'un paquet d'interruption Trap asynchrone pour tester la capture immédiate sur le tableau de bord.</p>
              </div>

              {/* Select Sender IP */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block uppercase font-mono">1. IP Étrangère source du Trap</label>
                <select
                  value={trapSimDeviceIp}
                  onChange={(e) => setTrapSimDeviceIp(e.target.value)}
                  className="w-full text-xs rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500"
                >
                  {devices.map(d => (
                    <option key={d.id} value={d.ip}>{d.name} ({d.ip})</option>
                  ))}
                  <option value="192.168.10.222">Hôte d'intrusion externe (192.168.10.222)</option>
                </select>
              </div>

              {/* Trap Type selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block uppercase font-mono">2. Type de Generic-Trap standard</label>
                <select
                  value={trapSimType}
                  onChange={(e) => setTrapSimType(e.target.value as any)}
                  className="w-full text-xs rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500"
                >
                  <option value="coldStart">Cold Start (0) - Réinitialisation lourde</option>
                  <option value="warmStart">Warm Start (1) - Redémarrage soft</option>
                  <option value="linkDown">Link Down (2) - Coupure port d'interface</option>
                  <option value="linkUp">Link Up (3) - Port rétabli</option>
                  <option value="authenticationFailure">Auth Failure (4) - Mot de passe incorrect</option>
                  <option value="enterpriseSpecific">Enterprise Specific (6) - Code d'urgence constructeur</option>
                </select>
              </div>

              {/* Severity & custom payload OIDs definitions */}
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block font-mono">3. Sévérité</label>
                  <select
                    value={trapSimSeverity}
                    onChange={(e) => setTrapSimSeverity(e.target.value as any)}
                    className="w-full text-xs rounded-lg border-slate-200 bg-white p-2 outline-none border focus:border-indigo-500"
                  >
                    <option value="info">Information</option>
                    <option value="warning">Avertissement</option>
                    <option value="critical">Critique / Alarme</option>
                  </select>
                </div>

                <div className="space-y-1 font-mono">
                  <label className="text-xs font-bold text-slate-700 block">4. Varbind OID</label>
                  <input
                    type="text"
                    value={trapSimCustomOid}
                    onChange={(e) => setTrapSimCustomOid(e.target.value)}
                    className="w-full text-xs rounded-lg border-slate-200 bg-white p-2 outline-none border focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1 font-mono">
                <label className="text-xs font-bold text-slate-700 block">5. Varbind Value</label>
                <input
                  type="text"
                  value={trapSimCustomVal}
                  onChange={(e) => setTrapSimCustomVal(e.target.value)}
                  className="w-full text-xs rounded-lg border-slate-200 bg-white p-2 outline-none border focus:border-indigo-500"
                />
              </div>

              {/* Message alarm details custom block */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block uppercase font-mono">6. Libellé / Message d'alerte spécifique</label>
                <textarea
                  value={trapSimMsg}
                  onChange={(e) => setTrapSimMsg(e.target.value)}
                  placeholder="Décrivez l'évènement d'interruption matériel..."
                  rows={3}
                  className="w-full text-xs rounded-lg border-slate-200 bg-white p-2.5 outline-none border focus:border-indigo-500 font-sans"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition shadow-md flex items-center justify-center gap-1.5"
              >
                <Send className="h-4 w-4" />
                Délivrer le Paquet TRAP SNMP
              </button>

            </form>

            {/* Right Hand: Visual Feed stream lists */}
            <div className="lg:col-span-2 space-y-4">
              
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
                
                <div className="flex justify-between items-center pb-2 border-b border-slate-105">
                  <div className="flex items-center gap-2">
                    <BellRing className="h-5 w-5 text-indigo-600 animate-pulse" />
                    <h3 className="font-bold text-slate-900 text-base">Historique des Traps SNMP interceptés (Trap Daemon Log)</h3>
                  </div>
                  <span className="font-bold text-[10px] text-teal-700 bg-teal-50 border border-teal-100 rounded px-2.5 py-1 font-mono uppercase">
                    Port Receveur : 162 UDP
                  </span>
                </div>

                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {traps.length === 0 ? (
                    <div className="py-20 text-center text-slate-400 italic font-sans text-sm">
                      Aucune interruption Trap reçue. Utilisez l'émetteur de gauche pour programmer des simulations !
                    </div>
                  ) : (
                    traps.map((tp) => (
                      <div 
                        key={tp.id}
                        className={`p-4 rounded-xl border flex flex-col md:flex-row justify-between gap-4 transition shadow-xs ${
                          tp.severity === 'critical' ? 'bg-rose-50/40 border-rose-200' :
                          tp.severity === 'warning' ? 'bg-amber-50/40 border-amber-200' :
                          'bg-indigo-50/20 border-indigo-150'
                        }`}
                      >
                        {/* Source info */}
                        <div className="space-y-2 flex-grow">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                              tp.severity === 'critical' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                              tp.severity === 'warning' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                              'bg-indigo-150 text-indigo-800'
                            }`}>
                              {tp.severity === 'critical' ? 'CRITIQUE' : tp.severity === 'warning' ? 'AVERTISSEMENT' : 'INFO'}
                            </span>
                            
                            <span className="text-xs font-mono font-bold text-slate-800 bg-white border border-slate-200 rounded px-1.5 py-0.5">
                              {tp.deviceName} ({tp.deviceIp})
                            </span>
                            
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(tp.timestamp).toLocaleTimeString()}
                            </span>
                          </div>

                          <p className="text-sm font-semibold text-slate-900 font-sans leading-snug">{tp.message}</p>

                          {/* Variable Bindings visual parser (Varbinds) */}
                          <div className="pt-2">
                            <span className="text-[10px] text-slate-500 font-bold font-mono tracking-wide uppercase block">Objets de liaison (Varbinds) intégrés :</span>
                            <div className="mt-1 space-y-1 bg-white border border-slate-200 p-2.5 rounded-lg flex flex-col gap-1 shadow-inner max-w-lg">
                              {tp.variables.map((va, idx) => (
                                <div key={idx} className="flex flex-col md:flex-row md:items-center justify-between text-[11px] font-mono gap-1">
                                  <span className="text-indigo-700 font-semibold">{va.oid} :</span>
                                  <span className="text-slate-800 font-bold bg-slate-50 border border-slate-100 px-1 py-0.5 rounded">
                                    [{va.type}] "{va.value}"
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>

                        {/* Generic Code segment */}
                        <div className="flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-4 text-center min-w-36 flex-shrink-0">
                          <span className="text-[9px] text-slate-400 font-mono uppercase block">Détails RFC-1157</span>
                          <span className="text-xs font-bold text-slate-700 font-mono mt-1 bg-slate-100 border border-slate-150 px-2 py-0.5 rounded">
                            Generic Code: {tp.genericTrap === 'enterpriseSpecific' ? '6' : tp.genericTrap === 'linkDown' ? '2' : tp.genericTrap === 'linkUp' ? '3' : '4'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium italic font-mono mt-1">
                            {tp.genericTrap}
                          </span>
                        </div>

                      </div>
                    ))
                  )}
                </div>

              </div>
            </div>

          </div>
        )}

        {/* --- TAB 5: DICTIONARY --- */}
        {activeTab === 'dictionary' && (
          <MibDictionary />
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            <span>Module d'étude de Supervision Réseau Locale via protocole SNMP (v1, v2c, v3)</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400 font-mono">
            <span>RFC 1157 • RFC 1213</span>
            <span>Made with React, Express & Recharts</span>
          </div>
        </div>
      </footer>

      {/* --- ADD NEW DEVICE MODAL DIALOG --- */}
      {showAddDeviceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scale-up">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Enregistrer un Équipement</h3>
              <button 
                onClick={() => setShowAddDeviceModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={saveNewDevice} className="space-y-4 text-xs">
              
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Nom complet de l'équipement</label>
                <input
                  type="text"
                  required
                  value={newDevName}
                  onChange={(e) => setNewDevName(e.target.value)}
                  placeholder="Ex: Switch Principal Cisco"
                  className="w-full text-xs rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Adresse IP</label>
                  <input
                    type="text"
                    required
                    value={newDevIp}
                    onChange={(e) => setNewDevIp(e.target.value)}
                    placeholder="Ex: 192.168.10.15"
                    className="w-full text-xs font-mono rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Rôle Réseau</label>
                  <select
                    value={newDevRole}
                    onChange={(e) => setNewDevRole(e.target.value as any)}
                    className="w-full text-xs rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                  >
                    <option value="router">Routeur</option>
                    <option value="switch">Switch</option>
                    <option value="server">Serveur</option>
                    <option value="firewall">Pare-feu</option>
                    <option value="printer">Imprimante</option>
                    <option value="iot">Objet Connecté (IoT)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Communauté READ</label>
                  <input
                    type="text"
                    value={newDevReadComm}
                    onChange={(e) => setNewDevReadComm(e.target.value)}
                    className="w-full text-xs font-mono rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Communauté WRITE</label>
                  <input
                    type="text"
                    value={newDevWriteComm}
                    onChange={(e) => setNewDevWriteComm(e.target.value)}
                    className="w-full text-xs font-mono rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Protocol SNMP</label>
                  <select
                    value={newDevVersion}
                    onChange={(e) => setNewDevVersion(e.target.value as any)}
                    className="w-full text-xs rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                  >
                    <option value="v1">v1</option>
                    <option value="v2c">v2c</option>
                    <option value="v3">v3 (Sécurisé)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Port Agent</label>
                  <input
                    type="number"
                    value={newDevPort}
                    onChange={(e) => setNewDevPort(Number(e.target.value))}
                    className="w-full text-xs rounded-lg border border-slate-200 p-2.5 outline-none focus:border-indigo-500 bg-slate-50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Description de l'usage</label>
                <textarea
                  value={newDevDesc}
                  onChange={(e) => setNewDevDesc(e.target.value)}
                  placeholder="Expliquez la liaison réseau..."
                  rows={2}
                  className="w-full text-xs rounded-lg border border-slate-200 p-2 text-slate-700 focus:border-indigo-500 bg-slate-50 outline-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddDeviceModal(false)}
                  className="px-4 py-2 bg-slate-150 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition text-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition text-xs shadow-md shadow-indigo-100"
                >
                  Ajouter à l'inventaire
                </button>
              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}
