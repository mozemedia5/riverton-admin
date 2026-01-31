import { useState, useEffect } from 'react';
import { aboutUsService } from '@/firebase/services';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Save, FileText, Eye } from 'lucide-react';

export default function AdminAboutEditor() {
  const { adminData } = useAuth();
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [aboutId, setAboutId] = useState<string | null>(null);

  const defaultContent = `<h2>Welcome to Liverton Market</h2>
<p>Your trusted online marketplace for quality products at unbeatable prices. We connect buyers with the best sellers to provide an exceptional shopping experience.</p>

<h3>Our Story</h3>
<p>Founded with a vision to revolutionize online shopping, Liverton Market has grown from a small startup to one of the most trusted e-commerce platforms. Our journey began with a simple idea: make quality products accessible to everyone.</p>

<h3>Our Mission</h3>
<p>We strive to provide a seamless shopping experience by offering:</p>
<ul>
  <li>Curated selection of quality products</li>
  <li>Competitive prices</li>
  <li>Fast and reliable delivery</li>
  <li>Exceptional customer service</li>
</ul>

<h3>Why Choose Us?</h3>
<p>At Liverton Market, customer satisfaction is our top priority. We work tirelessly to ensure every shopping experience is pleasant and hassle-free.</p>`;

  useEffect(() => {
    const fetchAboutUs = async () => {
      try {
        const aboutData = await aboutUsService.get();
        if (aboutData) {
          setContent(aboutData.content);
          setAboutId(aboutData.id);
        } else {
          setContent(defaultContent);
        }
      } catch (error) {
        console.error('Error fetching about us:', error);
        setContent(defaultContent);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAboutUs();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (aboutId) {
        await aboutUsService.update(aboutId, content, adminData?.name || 'Admin');
      } else {
        const newId = await aboutUsService.create({
          content,
          updatedAt: new Date() as any,
          updatedBy: adminData?.name || 'Admin'
        });
        setAboutId(newId);
      }
      toast.success('About Us page updated successfully');
    } catch (error) {
      console.error('Error saving about us:', error);
      toast.error('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    window.open('/about', '_blank');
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="w-6 h-6" />
          About Us Editor
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePreview}>
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={isSaving}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Editor */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4">
            <p className="text-sm text-gray-500">
              Edit the content below. HTML tags are supported for formatting.
            </p>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-96 px-4 py-3 border rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="Enter your content here..."
          />
        </CardContent>
      </Card>

      {/* Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Live Preview</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div 
            className="prose prose-emerald max-w-none"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
