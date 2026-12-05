import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createPart } from '@/services/partService';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const blank = { name: '', brand: '', compatible_models: '', price: '', condition: '', description: '', is_available: true };

export default function AdminAddPart() {
  const navigate = useNavigate();
  const [f, setF] = useState(blank);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const addFiles = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const room = MAX_FILES - files.length;
    if (picked.length > room) toast.error(`Only ${MAX_FILES} images are allowed.`);
    const ok = picked.slice(0, room).filter((x) => {
      if (!x.type.startsWith('image/')) return void toast.error(`${x.name} is not an image.`);
      if (x.size > MAX_BYTES) return void toast.error(`${x.name} is larger than 5 MB.`);
      return true;
    });
    if (ok.length) setFiles((p) => [...p, ...ok]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(f.price);
    const problem = !f.name.trim() ? 'Name is required' : f.price === '' || !(price >= 0) ? 'Enter a valid price' : null;
    if (problem) {
      setError(problem);
      toast.error(problem);
      return;
    }
    setError(null);
    const fd = new FormData();
    fd.append('name', f.name.trim());
    fd.append('brand', f.brand.trim());
    fd.append('compatible_models', f.compatible_models.trim());
    fd.append('price', String(price));
    fd.append('condition', f.condition.trim());
    fd.append('description', f.description.trim());
    fd.append('is_available', f.is_available ? 'true' : 'false');
    files.forEach((x, i) => fd.append(`image_${i + 1}`, x));
    setSaving(true);
    try {
      await createPart(fd);
      setDone(true);
      toast.success('Part added successfully!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save part.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const again = () => {
    setF(blank);
    setFiles([]);
    setDone(false);
  };

  return (
    <div className="min-h-screen px-4 py-12">
      <div className="container mx-auto max-w-3xl">
        <h1 className="text-5xl text-brand-ink mb-4">Add spare part</h1>
        <form onSubmit={submit} className="space-y-4 bg-card p-6 rounded-lg border border-border">
          {error && <div role="alert" className="text-sm text-brand-red-deep">{error}</div>}

          <div>
            <Label htmlFor="part-name">Name</Label>
            <Input id="part-name" value={f.name} onChange={set('name')} maxLength={200} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="part-brand">Brand</Label>
              <Input id="part-brand" value={f.brand} onChange={set('brand')} />
            </div>
            <div>
              <Label htmlFor="part-condition">Condition</Label>
              <Input id="part-condition" value={f.condition} onChange={set('condition')} placeholder="New, Used" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="part-price">Price (INR)</Label>
              <Input id="part-price" type="number" min={0} value={f.price} onChange={set('price')} />
            </div>
            <div>
              <Label htmlFor="part-models">Compatible models</Label>
              <Input id="part-models" value={f.compatible_models} onChange={set('compatible_models')} />
            </div>
          </div>
          <div>
            <Label htmlFor="part-desc">Description</Label>
            <textarea
              id="part-desc"
              value={f.description}
              onChange={set('description')}
              rows={4}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            />
          </div>
          <div className="flex items-center gap-3">
            <Checkbox id="part-stock" checked={f.is_available} onChange={(e) => setF((p) => ({ ...p, is_available: e.target.checked }))} />
            <Label htmlFor="part-stock" className="mb-0">In stock</Label>
          </div>

          <div>
            <Label htmlFor="part-images">Images</Label>
            <input
              ref={fileRef}
              id="part-images"
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                addFiles(e.target.files);
                e.currentTarget.value = '';
              }}
            />
            <div className="rounded-md border border-dashed border-muted-foreground/25 p-6 text-center">
              <p className="text-ink-muted text-sm mb-3">PNG or JPG, up to 5 MB each (max {MAX_FILES} files)</p>
              <div className="flex justify-center gap-2">
                <Button type="button" disabled={files.length >= MAX_FILES} onClick={() => fileRef.current?.click()}>Select images</Button>
                <Button type="button" variant="outline" onClick={() => setFiles([])}>Clear all</Button>
              </div>
            </div>
            {files.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm" aria-label="Selected images">
                {files.map((x, i) => (
                  <li key={`${x.name}-${i}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">{x.name} ({(x.size / (1024 * 1024)).toFixed(1)} MB)</span>
                    <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${x.name}`} onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add part'}</Button>
            <Button type="button" variant="outline" onClick={() => navigate('/admin')}>Cancel</Button>
          </div>
        </form>

        {done && (
          <div className="mt-6 p-4 rounded-lg bg-surface-2 border border-line flex flex-wrap items-center justify-between gap-3" role="status">
            <div>
              <h2 className="font-semibold text-brand-ink">Part added</h2>
              <p className="text-sm text-ink-muted">It is now listed in the spare parts catalog.</p>
            </div>
            <div className="flex gap-2">
              <Button type="button" onClick={again}>Add another</Button>
              <Button type="button" variant="outline" onClick={() => navigate('/parts')}>View parts</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
