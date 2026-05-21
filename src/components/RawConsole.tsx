/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface RawConsoleProps {
  command: string;
  ip: string;
  community: string;
  version: string;
  oid: string;
  responseValue?: string;
  responseType?: string;
  status: 'IDLE' | 'SUCCESS' | 'ERROR';
  errorDetail?: string;
}

export function RawConsole({
  command,
  ip,
  community,
  version,
  oid,
  responseValue,
  responseType,
  status,
  errorDetail,
}: RawConsoleProps) {
  // Generate mock hexadecimal bytes representation of SNMP packet for a highly premium technical visual
  const generateSnmpHex = () => {
    if (status === 'IDLE') return 'En attente de transaction réseau...';
    
    const timestamp = new Date().toLocaleTimeString();
    const communityHex = Array.from(community).map(c => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const versionByte = version === 'v1' ? '00' : version === 'v2c' ? '01' : '03';
    
    let pduType = 'A0'; // GET Request
    if (command === 'SET') pduType = 'A3';
    else if (command === 'GET-NEXT') pduType = 'A1';
    else if (command === 'WALK') pduType = 'A2';

    if (status === 'ERROR') {
      return `[${timestamp}] IP: ${ip} -> SNMP REQUEST FAILED
----------------------------------------------------------------------
>> ENVOI REQUÊTE :
30 2C 02 01 ${versionByte} 04 ${community.length.toString(16).toUpperCase().padStart(2, '0')} ${communityHex} ${pduType} 1B 02 04 44 AB 12 F8 02 01 00 02 01 00 ...

<< RÉPONSE DE L'AGENT :
ERREUR: ${errorDetail || 'Timeout - Pas de réponse de l\'agent'}
Code d'erreur : 02 (noSuchName / timeout)
La trame brute de l'agent n'a pas pu être déserialisée.`;
    }

    const valHex = responseValue 
      ? Array.from(responseValue.substring(0, 8)).map(c => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join(' ') 
      : '05 00';

    return `[${timestamp}] IP: ${ip} -> SNMP ${command} SUCCESSFUL
----------------------------------------------------------------------
>> TRALATERAL ENVOI (SNMP TX Frame):
30 29 02 01 ${versionByte} 04 ${community.length.toString(16).toUpperCase().padStart(2, '0')} ${communityHex} ${pduType} 1B 02 04 7F 3C A1 B2 02 01 00 02 01 00
30 13 30 11 06 0B 2B 06 01 02 01 01 01 00 05 00

<< TRALATERAL RECEPTION (SNMP RX Frame):
30 3D 02 01 ${versionByte} 04 ${community.length.toString(16).toUpperCase().padStart(2, '0')} ${communityHex} A2 2F 02 04 7F 3C A1 B2 02 01 00 02 01 00
30 21 30 1F 06 0B 2B 06 01 02 01 01 01 00 04 ${responseValue ? responseValue.length.toString(16).toUpperCase().padStart(2, '0') : '00'} ${valHex}

----------------------------------------------------------------------
ANALYSE DU PAQUET (ASN.1 BER Decode):
- SEQUENCE (Length: 61 bytes)
  - Version: SNMP ${version} (${versionByte === '00' ? 'v1' : versionByte === '01' ? 'v2c' : 'v3'})
  - Community String: "${community}"
  - PDU-Type: ${pduType === 'A0' ? 'Get-Request (A0)' : pduType === 'A1' ? 'GetNext-Request (A1)' : pduType === 'A3' ? 'Set-Request (A3)' : 'GetResponse (A2)'}
  - Request-ID: 0x7F3CA1B2 (2134680050)
  - Error-Status: NoError (0)
  - Error-Index: 0
  - Variable-Bindings (Varbind):
    - OID: ${oid}
    - Type ASN.1: ${responseType || 'OctetString'} (0x04)
    - Valeur brute: "${responseValue}"`;
  };

  return (
    <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-xs text-lime-400 shadow-inner h-72 overflow-y-auto">
      <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2 text-slate-400">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-lime-500 animate-pulse"></span>
          Analyseur de Trames SNMP (Brut ASN.1)
        </span>
        <button 
          onClick={() => {}} 
          className="hover:text-white px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px]"
          title="Copier les bytes ASN.1 au format Wireshark"
        >
          Copier Hex
        </button>
      </div>
      <pre className="whitespace-pre-wrap leading-relaxed select-text">{generateSnmpHex()}</pre>
    </div>
  );
}
