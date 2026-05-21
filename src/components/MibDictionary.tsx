/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, HelpCircle, Network, Info } from 'lucide-react';

interface MibItem {
  oid: string;
  name: string;
  type: string;
  desc: string;
  typical?: string;
}

const standardMibs: MibItem[] = [
  { oid: '1.3.6.1.2.1.1.1.0', name: 'sysDescr', type: 'OctetString', desc: 'Description complète du système (OS, matériel, versions logicielles).', typical: 'Linux srv01 5.15.0 ...' },
  { oid: '1.3.6.1.2.1.1.2.0', name: 'sysObjectID', type: 'ObjectIdentifier', desc: 'Identifiant d\'entreprise de l\'équipement attribué par l\'IANA.', typical: '1.3.6.1.4.1.9.1 (Cisco)' },
  { oid: '1.3.6.1.2.1.1.3.0', name: 'sysUpTime', type: 'TimeTicks', desc: 'Temps d\'activité de la partie d\'administration réseau (en centièmes de seconde).', typical: '128391200 (14 jours)' },
  { oid: '1.3.6.1.2.1.1.4.0', name: 'sysContact', type: 'OctetString (R/W)', desc: 'Informations de contact de la personne physique responsable de cet équipement.', typical: 'admin@corporate.com' },
  { oid: '1.3.6.1.2.1.1.5.0', name: 'sysName', type: 'OctetString (R/W)', desc: 'Nom de domaine de l\'hôte ou nom d\'identification réseau attribué de l\'équipement.', typical: 'ROUTER-PARIS-01' },
  { oid: '1.3.6.1.2.1.1.6.0', name: 'sysLocation', type: 'OctetString (R/W)', desc: 'Localisation physique de l\'équipement (bureau, bâtiment, rack).', typical: 'Salle Serveur A, Baie 3' },
  { oid: '1.3.6.1.2.1.2.1.0', name: 'ifNumber', type: 'Integer32', desc: 'Nombre global d\'interfaces réseau gérées par l\'équipement.', typical: '24' },
  { oid: '1.3.6.1.2.1.2.2.1.2.x', name: 'ifDescr', type: 'OctetString', desc: 'Description de l\'interface d\'index x (par ex. FastEthernet0/1, WAN, Loopback).', typical: 'GigabitEthernet1/0/1' },
  { oid: '1.3.6.1.2.1.2.2.1.5.x', name: 'ifSpeed', type: 'Gauge32', desc: 'Vitesse de l\'interface d\'index x en bits par seconde (bps).', typical: '1000000000 (1 Gbps)' },
  { oid: '1.3.6.1.2.1.2.2.1.8.x', name: 'ifOperStatus', type: 'Integer', desc: 'Statut actif opérationnel actuel de l\'interface (1 = Up, 2 = Down, 3 = Testing).', typical: '1 (Up)' },
  { oid: '1.3.6.1.2.1.2.2.1.10.x', name: 'ifInOctets', type: 'Counter32', desc: 'Nombre total d\'octets reçus sur cette interface depuis le démarrage.', typical: '4928104829' },
  { oid: '1.3.6.1.2.1.2.2.1.16.x', name: 'ifOutOctets', type: 'Counter32', desc: 'Nombre total d\'octets transmis en sortie depuis cette interface.', typical: '2938104928' },
  { oid: '1.3.6.1.4.1.2021.10.1.3.1', name: 'cpuLoad5Min', type: 'Gauge32', desc: 'Pourcentage ou index de charge CPU standard d\'équipements pour 5 minutes.', typical: '35%' },
];

export function MibDictionary() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <BookOpen className="h-6 w-6 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-900">Dictionnaire des MIBs & OIDs Standards</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          La base d'information de gestion (<strong>MIB</strong> ou Management Information Base) est structurée hierarchiquement de façon arborescente. L'identifiant d'objet (<strong>OID</strong>) permet de localiser de façon unique chaque paramètre supervisé dans cet arbre.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-100">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-500 uppercase">SNMP GET</h4>
            <p className="text-xs text-slate-600">Interroge l'agent pour lire la valeur absolue d'un OID exact. Par convention, les variables scalaires se terminent par un index <code>.0</code>.</p>
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-500 uppercase">SNMP GET-NEXT</h4>
            <p className="text-xs text-slate-600">Recherche lexicographiquement la variable suivante dans l'arbre. Permet d'explorer de nouvelles branches sans en connaître les OIDs à l'avance.</p>
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-500 uppercase">SNMP WALK</h4>
            <p className="text-xs text-slate-600">Enchaîne plusieurs appels successifs à GET-NEXT en boucle pour déverser de façon récursive toute une portion (un sous-arbre complet) de la MIB d'un équipement.</p>
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="p-3">OIDs Numériques</th>
                <th className="p-3">Nom Symbolique</th>
                <th className="p-3">Type ASN.1</th>
                <th className="p-3">Définition & Description</th>
                <th className="p-3">Exemple Typique</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-sans text-slate-600">
              {standardMibs.map((mib, i) => (
                <tr key={i} className="hover:bg-slate-50/50 transition">
                  <td className="p-3 font-mono text-indigo-700 font-medium select-all">{mib.oid}</td>
                  <td className="p-3 font-mono font-bold text-teal-700">{mib.name}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 border border-slate-200 font-medium">{mib.type}</span></td>
                  <td className="p-3 max-w-sm leading-relaxed">{mib.desc}</td>
                  <td className="p-3 text-slate-500 font-mono italic">{mib.typical || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6 flex gap-4 items-start">
        <div className="p-2 bg-indigo-600 text-white rounded-lg">
          <Network className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h3 className="font-bold text-indigo-900">Structure de l'arbre OID MIB-II</h3>
          <p className="text-xs text-indigo-700 leading-relaxed">
            Le standard ISO définit la structure globale sous forme de segments : <code className="bg-indigo-100 px-1 py-0.5 rounded text-indigo-900">.1.3.6.1.2.1</code> correspond au sous-arbre standard de l'internet et de MIB-II. Les branches descendantes les plus notables :
          </p>
          <ul className="text-xs text-indigo-800 list-disc list-inside space-y-1 ml-2 pl-2">
            <li><code>.1.3.6.1.2.1.1</code> : <strong>system</strong> (Uptime, Nom, Description de l'appareil)</li>
            <li><code>.1.3.6.1.2.1.2</code> : <strong>interfaces</strong> (Ports réseaux, débits, vitesses de liens, octets entractes)</li>
            <li><code>.1.3.6.1.2.1.4</code> : <strong>ip</strong> (Tables d'adresses IP, tables de routage locale, forwarding actif)</li>
            <li><code>.1.3.6.1.2.1.25</code> : <strong>host</strong> (Ressources de l'hôte, mémoire RAM disponible, stockage, logiciels)</li>
            <li><code>.1.3.6.1.4.1</code> : <strong>enterprises</strong> (OIDs constructeurs spécifiques : Cisco, HP, Fortinet, etc.)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
