import { useState, useEffect } from 'react';
import { settingsService } from '@/firebase/services';
import type { Settings } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Save, Settings as SettingsIcon, Phone, Truck, CreditCard } from 'lucide-react';

export default function AdminSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    contactPhone: '',
    whatsappNumber: '',
    pickupRules: '',
    deliveryTimingRules: '',
    deliveryFee: '5.99',
    freeDeliveryThreshold: '50'
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await settingsService.get();
        if (data) {
          setSettings(data);
          setFormData({
            contactPhone: data.contactPhone || '',
            whatsappNumber: data.whatsappNumber || '',
            pickupRules: data.pickupRules || '',
            deliveryTimingRules: data.deliveryTimingRules || '',
            deliveryFee: data.deliveryFee?.toString() || '5.99',
            freeDeliveryThreshold: data.freeDeliveryThreshold?.toString() || '50'
          });
        }
      } catch (error) {
        console.error('Error fetching settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const data = {
        contactPhone: formData.contactPhone,
        whatsappNumber: formData.whatsappNumber,
        pickupRules: formData.pickupRules,
        deliveryTimingRules: formData.deliveryTimingRules,
        deliveryFee: parseFloat(formData.deliveryFee),
        freeDeliveryThreshold: parseFloat(formData.freeDeliveryThreshold)
      };

      if (settings?.id) {
        await settingsService.update(settings.id, data);
      } else {
        await settingsService.create(data);
      }

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
        <div className="h-96 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <SettingsIcon className="w-6 h-6" />
          Platform Settings
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contact Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contactPhone">Contact Phone</Label>
                <Input
                  id="contactPhone"
                  name="contactPhone"
                  value={formData.contactPhone}
                  onChange={handleChange}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div>
                <Label htmlFor="whatsappNumber">WhatsApp Number</Label>
                <Input
                  id="whatsappNumber"
                  name="whatsappNumber"
                  value={formData.whatsappNumber}
                  onChange={handleChange}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Delivery Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="w-5 h-5" />
              Delivery Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="deliveryFee">Delivery Fee ($)</Label>
                <Input
                  id="deliveryFee"
                  name="deliveryFee"
                  type="number"
                  step="0.01"
                  value={formData.deliveryFee}
                  onChange={handleChange}
                />
              </div>
              <div>
                <Label htmlFor="freeDeliveryThreshold">Free Delivery Threshold ($)</Label>
                <Input
                  id="freeDeliveryThreshold"
                  name="freeDeliveryThreshold"
                  type="number"
                  step="0.01"
                  value={formData.freeDeliveryThreshold}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="pickupRules">Pickup Rules</Label>
              <textarea
                id="pickupRules"
                name="pickupRules"
                value={formData.pickupRules}
                onChange={handleChange}
                placeholder="Enter pickup rules and instructions..."
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="deliveryTimingRules">Delivery Timing Rules</Label>
              <textarea
                id="deliveryTimingRules"
                name="deliveryTimingRules"
                value={formData.deliveryTimingRules}
                onChange={handleChange}
                placeholder="Enter delivery timing information..."
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button 
            type="submit" 
            className="bg-emerald-600 hover:bg-emerald-700"
            disabled={isSaving}
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
