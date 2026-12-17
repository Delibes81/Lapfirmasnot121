import React, { useState } from 'react';
import { X, Laptop, Building, Hash, Save, Fingerprint } from 'lucide-react';
import { Laptop as LaptopType, BiometricDevice } from '../types';
import { laptopService } from '../services/laptopService';
import { biometricService } from '../services/biometricService';
import InventoryFields from './InventoryFields';
import { InventoryValues, toInventoryPayload } from '../lib/inventory';

interface EditLaptopModalProps {
  laptop: LaptopType;
  onUpdate: (updatedLaptop: LaptopType) => void;
  onClose: () => void;
  existingLaptops: LaptopType[];
}

export default function EditLaptopModal({ laptop, onUpdate, onClose, existingLaptops }: EditLaptopModalProps) {
  const [formData, setFormData] = useState({
    name: laptop.name || '',
    brand: laptop.brand,
    model: laptop.model,
    serialNumber: laptop.serialNumber,
    defaultBiometric: laptop.defaultBiometric || '',
    isPublic: laptop.isPublic ?? true
  });

  const [inventory, setInventory] = useState<InventoryValues>({
    locationType: laptop.locationType,
    roomId: laptop.roomId ?? '',
    inventoryNumber: laptop.inventoryNumber ?? '',
    processor: laptop.processor ?? '',
    ram: laptop.ram ?? '',
    storage: laptop.storage ?? '',
    purchaseDate: laptop.purchaseDate ?? '',
    warrantyUntil: laptop.warrantyUntil ?? '',
    notes: laptop.notes ?? ''
  });
  const [existingBiometrics, setExistingBiometrics] = useState<BiometricDevice[]>([]);
  
  React.useEffect(() => {
    biometricService.getAllBiometricDevices().then(setExistingBiometrics).catch(console.error);
  }, []);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.brand.trim()) {
      newErrors.brand = 'La marca es requerida';
    }

    if (!formData.model.trim()) {
      newErrors.model = 'El modelo es requerido';
    }

    if (!formData.serialNumber.trim()) {
      newErrors.serialNumber = 'El número de serie es requerido';
    } else if (
      formData.serialNumber !== laptop.serialNumber &&
      existingLaptops.some(l => l.serialNumber === formData.serialNumber)
    ) {
      newErrors.serialNumber = 'Este número de serie ya existe';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setIsLoading(true);
      
      const updatedLaptop = await laptopService.updateLaptop(laptop.id, {
        name: formData.name.trim() || null,
        brand: formData.brand,
        model: formData.model,
        serialNumber: formData.serialNumber,
        defaultBiometric: formData.defaultBiometric || null,
        isPublic: formData.isPublic,
        ...toInventoryPayload(inventory)
      });

      onUpdate(updatedLaptop);
    } catch (error) {
      console.error('Error updating laptop:', error);
      alert('Error al actualizar la laptop. Por favor, inténtalo de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center mr-3">
              <Laptop className="h-5 w-5 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Editar Laptop</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Laptop ID Display */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center mr-3">
                <Laptop className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{laptop.id}</h3>
                <p className="text-sm text-gray-500">ID del equipo</p>
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              <Laptop className="h-4 w-4 inline mr-1" />
              Nombre del Equipo (Opcional)
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors border-gray-300"
              placeholder="Ej: Lap Notaría 1"
            />
          </div>

          {/* Brand */}
          <div>
            <label htmlFor="brand" className="block text-sm font-medium text-gray-700 mb-2">
              <Building className="h-4 w-4 inline mr-1" />
              Marca
            </label>
            <input
              type="text"
              id="brand"
              value={formData.brand}
              onChange={(e) => handleInputChange('brand', e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors ${
                errors.brand ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ej: Dell, HP, Lenovo"
            />
            {errors.brand && (
              <p className="mt-1 text-sm text-red-600">{errors.brand}</p>
            )}
          </div>

          {/* Model */}
          <div>
            <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-2">
              <Laptop className="h-4 w-4 inline mr-1" />
              Modelo
            </label>
            <input
              type="text"
              id="model"
              value={formData.model}
              onChange={(e) => handleInputChange('model', e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors ${
                errors.model ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ej: Latitude 5520, EliteBook 840"
            />
            {errors.model && (
              <p className="mt-1 text-sm text-red-600">{errors.model}</p>
            )}
          </div>

          {/* Serial Number */}
          <div>
            <label htmlFor="serialNumber" className="block text-sm font-medium text-gray-700 mb-2">
              <Hash className="h-4 w-4 inline mr-1" />
              Número de Serie
            </label>
            <input
              type="text"
              id="serialNumber"
              value={formData.serialNumber}
              onChange={(e) => handleInputChange('serialNumber', e.target.value.toUpperCase())}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors font-mono ${
                errors.serialNumber ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ej: DL5520001"
            />
            {errors.serialNumber && (
              <p className="mt-1 text-sm text-red-600">{errors.serialNumber}</p>
            )}
          </div>

          {/* Default Biometric Selection */}
          <div>
            <label htmlFor="defaultBiometric" className="block text-sm font-medium text-gray-700 mb-2">
              <Fingerprint className="h-4 w-4 inline mr-1" />
              Biométrico por Defecto (Opcional)
            </label>
            <select
              id="defaultBiometric"
              value={formData.defaultBiometric}
              onChange={(e) => handleInputChange('defaultBiometric', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono"
            >
              <option value="">Sin biométrico</option>
              {existingBiometrics.map((device) => (
                <option key={device.id} value={device.serialNumber}>
                  {device.serialNumber}
                </option>
              ))}
            </select>
          </div>

          <InventoryFields value={inventory} onChange={setInventory} />

          {/* isPublic Toggle */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPublic"
              checked={formData.isPublic}
              onChange={(e) => handleInputChange('isPublic', e.target.checked)}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label htmlFor="isPublic" className="ml-2 block text-sm font-medium text-gray-700">
              Visible en Público
            </label>
          </div>

          {/* Actions */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors font-medium"
              disabled={isLoading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all font-medium shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Guardar Cambios
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}