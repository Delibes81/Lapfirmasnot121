import React, { useState, useEffect, useMemo } from 'react';
import { Plus, History, Settings, Fingerprint, Users, User, Inbox, DoorOpen, ClipboardList, Wrench } from 'lucide-react';
import LaptopManagement from './LaptopManagement';
import HistoryPanel from './HistoryPanel';
import BiometricManagement from './BiometricManagement';
import LawyerManagement from './LawyerManagement';
import PasanteManagement from './PasanteManagement';
import AddLaptopModal from './AddLaptopModal';
import RequestsPanel from './RequestsPanel';
import RoomManagement from './RoomManagement';
import IncidentLog from './IncidentLog';
import MaintenancePanel from './MaintenancePanel';
import { roomService } from '../services/roomService';
import { incidentService } from '../services/incidentService';
import { Laptop, Assignment, Room } from '../types';
import { assignmentService } from '../services/assignmentService';
import { requestService } from '../services/requestService';

interface AdminViewProps {
  laptops: Laptop[];
  setLaptops: React.Dispatch<React.SetStateAction<Laptop[]>>;
  onDataChange: () => void;
  displayName: string;
}

export type AdminTab = 'management' | 'rooms' | 'incidents' | 'maintenance' | 'biometric' | 'lawyers' | 'pasantes' | 'history' | 'requests';

export default function AdminView({ laptops, setLaptops, onDataChange, displayName }: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('management');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [openIncidents, setOpenIncidents] = useState(0);
  const roomNames = useMemo(() => Object.fromEntries(rooms.map(r => [r.id, r.name])), [rooms]);

  useEffect(() => {
    roomService.getAll().then(setRooms).catch(console.error);
    incidentService
      .getAll()
      .then(list => setOpenIncidents(list.filter(i => i.status === 'abierta').length))
      .catch(console.error);
  }, [activeTab]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);

  // Check for pending requests
  useEffect(() => {
    const fetchCount = async () => {
      try {
        const reqs = await requestService.getPendingRequests();
        setPendingRequestsCount(reqs.length);
      } catch (error) {
        console.error('Error fetching requests count:', error);
      }
    };
    fetchCount();
  }, [activeTab]); // Refresh when changing tabs to keep it updated

  // Fetch assignments when history tab is active
  useEffect(() => {
    if (activeTab === 'history') {
      setAssignmentsLoading(true);
      assignmentService.getAllAssignments()
        .then(setAssignments)
        .catch(console.error)
        .finally(() => setAssignmentsLoading(false));
    }
  }, [activeTab]);

  const tabs: { id: AdminTab; label: string; icon: JSX.Element; badge?: number }[] = [
    { id: 'management', label: 'Equipos', icon: <Settings className="h-4 w-4 mr-2" /> },
    { id: 'rooms', label: 'Salas', icon: <DoorOpen className="h-4 w-4 mr-2" /> },
    { id: 'incidents', label: 'Bitácora de fallas', icon: <ClipboardList className="h-4 w-4 mr-2" />, badge: openIncidents },
    { id: 'maintenance', label: 'Mantenimiento', icon: <Wrench className="h-4 w-4 mr-2" /> },
    { id: 'biometric', label: 'Biométricos', icon: <Fingerprint className="h-4 w-4 mr-2" /> },
    { id: 'lawyers', label: 'Personas', icon: <Users className="h-4 w-4 mr-2" /> },
    { id: 'pasantes', label: 'Pasantes', icon: <User className="h-4 w-4 mr-2" /> },
    { id: 'history', label: 'Historial', icon: <History className="h-4 w-4 mr-2" /> },
    { id: 'requests', label: 'Solicitudes', icon: <Inbox className="h-4 w-4 mr-2" />, badge: pendingRequestsCount }
  ];

  const addLaptop = (newLaptop: Laptop) => {
    setLaptops([...laptops, newLaptop]);
    setShowAddModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Admin Header */}
      <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/50 shadow-sm mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Panel de Administración</h2>
            <p className="text-gray-600 mt-1">Gestión completa del inventario de laptops</p>
          </div>
          
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-notaria-600 to-notaria-700 text-white rounded-xl hover:from-notaria-700 hover:to-notaria-800 transition-all shadow-sm hover:shadow-md"
          >
            <Plus className="h-4 w-4 mr-2" />
            Agregar Laptop
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-1 mt-6 bg-gray-100 p-1 rounded-xl">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 min-w-[140px] flex items-center justify-center px-3 py-2 rounded-lg text-sm font-medium transition-all relative ${
                activeTab === t.id ? 'bg-white text-notaria-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t.icon}
              {t.label}
              {!!t.badge && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'management' ? (
        <LaptopManagement 
          laptops={laptops}
          setLaptops={setLaptops}
          onDataChange={onDataChange}
        />
      ) : activeTab === 'rooms' ? (
        <RoomManagement laptops={laptops} />
      ) : activeTab === 'incidents' ? (
        <IncidentLog laptops={laptops} roomNames={roomNames} displayName={displayName} onLaptopsChanged={onDataChange} />
      ) : activeTab === 'maintenance' ? (
        <MaintenancePanel laptops={laptops} roomNames={roomNames} displayName={displayName} onGoToLog={() => setActiveTab('incidents')} />
      ) : activeTab === 'biometric' ? (
        <BiometricManagement laptops={laptops} />
      ) : activeTab === 'lawyers' ? (
        <LawyerManagement />
      ) : activeTab === 'pasantes' ? (
        <PasanteManagement />
      ) : activeTab === 'requests' ? (
        <RequestsPanel laptops={laptops} onLaptopsChanged={onDataChange} />
      ) : (
        assignmentsLoading ? (
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-8 border border-gray-200/50 shadow-sm">
            <div className="flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-notaria-600 border-t-transparent rounded-full animate-spin mr-3"></div>
              <p className="text-gray-600">Cargando historial...</p>
            </div>
          </div>
        ) : (
          <HistoryPanel laptops={laptops} assignments={assignments} />
        )
      )}

      {/* Add Laptop Modal */}
      {showAddModal && (
        <AddLaptopModal
          onAdd={addLaptop}
          onClose={() => setShowAddModal(false)}
          existingLaptops={laptops}
        />
      )}
    </div>
  );
}