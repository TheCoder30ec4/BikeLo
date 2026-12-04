import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { createBike } from '@/services/bikeService';

export default function AdminAddBike() {
  const navigate = useNavigate();

  const [make, setMake] = useState('');
  const [modelName, setModelName] = useState('');
  const [year, setYear] = useState<number | ''>('');
  const [kmDriven, setKmDriven] = useState<number | ''>('');
  const [ownership, setOwnership] = useState<number | ''>('');
  const [price, setPrice] = useState<number | ''>('');
  const [insurance, setInsurance] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [isAd, setIsAd] = useState(false);
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<
    { id: string; file: File; preview: string | null }[]
  >([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_FILES = 6;
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const createPreview = (file: File) =>
    new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : '');
      };
      reader.readAsDataURL(file);
    });

  const addFiles = async (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    const allowed = MAX_FILES - files.length;
    if (arr.length > allowed) toast.error(`Only ${MAX_FILES} images are allowed.`);
    const slice = arr.slice(0, allowed);
    const newItems: { id: string; file: File; preview: string | null }[] = [];
    for (const f of slice) {
      if (!f.type.startsWith('image/')) {
        toast.error(`${f.name} is not an image.`);
        continue;
      }
      // limit file size to 5MB
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name} is larger than 5 MB.`);
        continue;
      }
      const preview = await createPreview(f);
      newItems.push({ id: Date.now().toString() + Math.random(), file: f, preview });
    }
    if (newItems.length) setFiles((prev) => [...prev, ...newItems]);
  };

  const validate = () => {
    if (!make.trim() || !modelName.trim()) return 'Make and model are required';
    if (!year || Number(year) < 1900 || Number(year) > 2100 || !Number.isInteger(Number(year))) return 'Enter a valid year between 1900 and 2100';
    if (kmDriven === '' || Number(kmDriven) < 0) return 'Enter valid km driven';
    if (ownership === '' || Number(ownership) < 1) return 'Ownership must be 1 or more';
    if (price === '' || Number(price) < 0) return 'Enter valid price';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate();
    if (v) {
      setError(v);
      toast.error(v);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    setUploadErrors([]);

    try {
      const fd = new FormData();
      fd.append('make', make.trim());
      fd.append('model_name', modelName.trim());
      fd.append('year', String(Number(year)));
      fd.append('km_driven', String(Number(kmDriven)));
      fd.append('ownership', String(Number(ownership)));
      fd.append('price', String(Number(price)));
      fd.append('description', description.trim());
      fd.append('insurance', insurance ? 'true' : 'false');
      fd.append('is_new', isNew ? 'true' : 'false');
      fd.append('ads', isAd ? 'true' : 'false');
      files.slice(0, MAX_FILES).forEach((f, i) => fd.append(`image_${i + 1}`, f.file));

      setIsUploading(true);
      await createBike(fd);
      setUploadComplete(true);
      toast.success('Bike added successfully!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save bike.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-12">
      <div className="container mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold mb-4">Add Bike</h1>
        <form onSubmit={handleSubmit} className="space-y-4 bg-card p-6 rounded-lg border border-border">
          {error && <div role="alert" className="text-sm text-red-600">{error}</div>}

          <div>
            <Label htmlFor="make">Make</Label>
            <Input id="make" value={make} onChange={(e) => setMake(e.target.value)} />
          </div>

          <div>
            <Label htmlFor="modelName">Model Name</Label>
            <Input id="modelName" value={modelName} onChange={(e) => setModelName(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="year">Year</Label>
              <Input id="year" type="number" value={year} onChange={(e) => setYear(e.target.value === '' ? '' : Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="kmDriven">KM Driven</Label>
              <Input id="kmDriven" type="number" value={kmDriven} onChange={(e) => setKmDriven(e.target.value === '' ? '' : Number(e.target.value))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ownership">Ownership</Label>
              <Input id="ownership" type="number" value={ownership} onChange={(e) => setOwnership(e.target.value === '' ? '' : Number(e.target.value))} />
            </div>
            <div>
              <Label htmlFor="price">Price</Label>
              <Input id="price" type="number" value={price} onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))} />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <Checkbox id="insurance" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} />
              <Label htmlFor="insurance" className="mb-0">Insurance</Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="isNew" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} />
              <Label htmlFor="isNew" className="mb-0">New bike</Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="isAd" checked={isAd} onChange={(e) => setIsAd(e.target.checked)} />
              <Label htmlFor="isAd" className="mb-0">Show as ad (hidden from the catalog)</Label>
            </div>
          </div>

          <div>
            <Label htmlFor="images">Images</Label>
            <div
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
              }}
              className={`rounded-md border p-6 text-center ${isDragging ? 'border-primary bg-primary/5' : 'border-dashed border-muted-foreground/25 hover:border-muted-foreground/50'}`}
            >
              <input
                ref={fileInputRef}
                id="images"
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.currentTarget.value = '';
                }}
              />
              <div className="flex flex-col items-center gap-3">
                <div className="text-muted-foreground text-sm">
                  PNG or JPG, up to 5 MB each (max 6 files)
                </div>
                <div className="flex gap-2">
                  <Button type="button" onClick={() => fileInputRef.current?.click()}>Select images</Button>
                  <Button variant="outline" type="button" onClick={() => setFiles([])}>Clear all</Button>
                </div>
              </div>
            </div>

            {files.length > 0 && (
              <>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <h4 className="text-sm font-medium">Gallery ({files.length}/{MAX_FILES})</h4>
                    <div className="text-muted-foreground text-xs">
                      Total: {(files.reduce((acc, f) => acc + f.file.size, 0) / (1024 * 1024)).toFixed(1)} MB
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3">
                  {files.map((f) => (
                    <div key={f.id} className="relative group">
                      <img src={f.preview || ''} alt={f.file.name} className="w-full h-40 object-cover rounded" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 flex items-center justify-center gap-2">
                        <Button type="button" size="sm" variant="secondary" onClick={() => setSelectedPreview(f.preview)}>View</Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setFiles((prev) => prev.filter((p) => p.id !== f.id))}>Remove</Button>
                      </div>
                      <div className="mt-1 text-xs truncate">{f.file.name}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <Button type="submit" disabled={isSubmitting || isUploading}>
              {isUploading ? 'Uploading...' : isSubmitting ? 'Saving...' : 'Add Bike'}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/admin')}>Cancel</Button>
          </div>
        </form>
        
        {/* Upload Status */}
        {uploadComplete && (
          <div className="mt-6 p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-green-800 dark:text-green-200">Upload completed</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Your bike and images were uploaded successfully.</p>
                {uploadErrors.length > 0 && (
                  <div className="mt-2 text-sm text-red-600 dark:text-red-400">
                    Some uploads failed:
                    <ul className="list-disc ml-5">
                      {uploadErrors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" onClick={() => {
                  setDescription(''); setIsNew(false); setIsAd(false);
                  setMake(''); setModelName(''); setYear(''); setKmDriven(''); setOwnership(''); setPrice(''); setInsurance(false);
                  setFiles([]); setUploadErrors([]); setUploadComplete(false);
                }}>Add another</Button>
                <Button type="button" variant="outline" onClick={() => navigate('/admin')}>Go to Admin</Button>
              </div>
            </div>
          </div>
        )}

        <Dialog open={!!selectedPreview} onOpenChange={(o) => !o && setSelectedPreview(null)} label="Image preview" >
          {selectedPreview && <img src={selectedPreview} alt="Selected bike, full size" className="w-full h-auto object-contain rounded" />}
        </Dialog>
      </div>
    </div>
  );
}

