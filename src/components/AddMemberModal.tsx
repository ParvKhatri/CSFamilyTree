import React, { useState, useEffect } from 'react';
import type { Gender, PersonData } from '../types';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<PersonData>, relationSpec: string) => void;
  direction: 'top' | 'bottom' | 'left' | 'right' | null;
  initialData?: PersonData | null; // For editing
  existingGotras?: string[];
}

const AddMemberModal: React.FC<AddMemberModalProps> = ({ isOpen, onClose, onSave, direction, initialData, existingGotras = [] }) => {
  const { language } = useLanguage();
  // If we have initialData, we are editing, so skip step 1.
  const [step, setStep] = useState(1);
  const [relationSpec, setRelationSpec] = useState<string>('');
  
  const [formData, setFormData] = useState<Partial<PersonData>>({
    name: '',
    gotra: '',
    gender: 'Male',
    age: '',
    address: '',
    birthdate: '',
    mainImage: '',
    additionalImages: [],
    bodyDescription: ''
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({ ...initialData, deathdate: initialData.deathdate || '' });
        setStep(2); // Skip relation selection when editing
        setRelationSpec('');
      } else {
        setStep(1);
        setRelationSpec('');
        setFormData({
          name: '',
          gotra: '',
          gender: 'Male',
          age: '',
          address: '',
          birthdate: '',
          deathdate: '',
          latitude: '',
          longitude: '',
          mainImage: '',
          additionalImages: [],
          bodyDescription: ''
        });
      }
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleNext = (relation: string, gender: Gender) => {
    setRelationSpec(relation);
    setFormData(prev => ({ ...prev, gender }));
    setStep(2);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData, relationSpec);
    onClose();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, mainImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const parseCoordinates = (input: string): { lat: string; lng: string } | null => {
    if (!input) return null;
    // Check if input contains comma, semicolon, tab, or slash
    if (!input.includes(',') && !input.includes(';') && !input.includes('\t') && !input.includes('/')) {
      return null;
    }
    const parts = input.split(/[,;\t/]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const raw1 = parts[0];
      const raw2 = parts[1];
      const is1South = /s/i.test(raw1);
      const is2West = /w/i.test(raw2);
      const is1West = /w/i.test(raw1);
      const is2South = /s/i.test(raw2);

      const num1 = parseFloat(raw1.replace(/[^\d.-]/g, ''));
      const num2 = parseFloat(raw2.replace(/[^\d.-]/g, ''));

      if (!isNaN(num1) && !isNaN(num2)) {
        let lat = num1;
        let lng = num2;

        if (is1South) lat = -Math.abs(lat);
        if (is2West) lng = -Math.abs(lng);
        if (is1West) lng = -Math.abs(lng);
        if (is2South) lat = -Math.abs(lat);

        // If num1 is outside [-90, 90] but within [-180, 180] and num2 is within [-90, 90], it is [lng, lat]
        if (Math.abs(num1) > 90 && Math.abs(num1) <= 180 && Math.abs(num2) <= 90) {
          return { lat: String(num2), lng: String(num1) };
        }

        return { lat: String(lat), lng: String(lng) };
      }
    }
    return null;
  };

  const handleLatitudeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const parsed = parseCoordinates(val);
    if (parsed) {
      setFormData(prev => ({
        ...prev,
        latitude: parsed.lat,
        longitude: parsed.lng
      }));
    } else {
      setFormData(prev => ({ ...prev, latitude: val }));
    }
  };

  const handleLongitudeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const parsed = parseCoordinates(val);
    if (parsed) {
      setFormData(prev => ({
        ...prev,
        latitude: parsed.lat,
        longitude: parsed.lng
      }));
    } else {
      setFormData(prev => ({ ...prev, longitude: val }));
    }
  };

  const handleLocationPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedData = e.clipboardData.getData('text');
    const parsed = parseCoordinates(pastedData);
    if (parsed) {
      e.preventDefault();
      setFormData(prev => ({
        ...prev,
        latitude: parsed.lat,
        longitude: parsed.lng
      }));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-3 sm:p-4 overflow-x-hidden overflow-y-auto">
      <div className="parchment-card w-full max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col relative animate-pop-in touch-pan-y">
        
        {/* Decorative corner borders */}
        <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-[#8b5a2b] opacity-60 pointer-events-none"></div>
        <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-[#8b5a2b] opacity-60 pointer-events-none"></div>
        <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-[#8b5a2b] opacity-60 pointer-events-none"></div>
        <div className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-[#8b5a2b] opacity-60 pointer-events-none"></div>

        <div className="p-4 sm:p-5 border-b-2 border-[#8b5a2b] border-opacity-30 flex justify-between items-center sticky top-0 bg-[#fdf5e6] z-10 shrink-0">
          <h2 className="text-lg sm:text-xl font-bold text-[#4a2e12] tracking-wider uppercase">
            {initialData ? (language ? t('editDetails', language) : 'Edit Details') : (language ? t('addMember', language) : 'Add Member')}
          </h2>
          <button onClick={onClose} className="text-[#8b5a2b] hover:text-[#4a2e12] font-bold text-2xl transition-colors hover:scale-110 cursor-pointer">&times;</button>
        </div>
        
        <div className="p-4 sm:p-6 flex-1 text-[#4a2e12] overflow-x-hidden">
          {step === 1 && !initialData && (
            <div className="flex flex-col gap-4">
              <h3 className="text-base sm:text-lg font-semibold mb-2 text-center italic border-b border-[#8b5a2b] pb-2">{language ? t('selectRelation', language) : 'Select Relation'}</h3>
              
              <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
                {direction === 'top' && (
                  <>
                    <button onClick={() => handleNext('Father', 'Male')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('father', language) : 'Father'}</button>
                    <button onClick={() => handleNext('Mother', 'Female')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('mother', language) : 'Mother'}</button>
                  </>
                )}
                
                {direction === 'bottom' && (
                  <>
                    <button onClick={() => handleNext('Son', 'Male')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('son', language) : 'Son'}</button>
                    <button onClick={() => handleNext('Daughter', 'Female')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('daughter', language) : 'Daughter'}</button>
                  </>
                )}

                {(direction === 'left' || direction === 'right') && (
                  <>
                    <button onClick={() => handleNext('Brother', 'Male')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('brother', language) : 'Brother'}</button>
                    <button onClick={() => handleNext('Sister', 'Female')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('sister', language) : 'Sister'}</button>
                    <button onClick={() => handleNext('Partner', 'Female')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('wife', language) : 'Wife'}</button>
                    <button onClick={() => handleNext('Partner', 'Male')} className="p-3 border-2 border-[#8b5a2b] rounded-lg bg-[#f4ecd8] hover:bg-[#e8dcc4] text-center font-bold uppercase tracking-widest transition-colors shadow-sm cursor-pointer">{language ? t('husband', language) : 'Husband'}</button>
                  </>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 overflow-x-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="flex flex-col">
                  <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('fullName', language) : 'Full Name'}</label>
                  <input required type="text" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="flex flex-col relative">
                  <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('gotra', language) : 'Gotra'}</label>
                  <input type="text" list="gotra-options" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.gotra || ''} onChange={e => setFormData({...formData, gotra: e.target.value})} placeholder={language === 'hi' ? 'चुनें या लिखें...' : 'Select or type...'} />
                  <datalist id="gotra-options">
                    {/* Combine existing gotras with common Chhimpa gotras */}
                    {Array.from(new Set([
                      ...existingGotras,
                      'Bhati', 'Panwar', 'Parmar', 'Chauhan', 'Gehlot', 'Tak', 'Deora', 'Molani',
                      'Battu', 'Taggar', 'Rai', 'Kamboh', 'Saggu', 'Sran', 'Bagria', 'Hallan',
                      'Chahil', 'Aulakh', 'Bedi', 'Karir', 'Pharwaha', 'Neeraj', 'Sappal', 'Garcha',
                      'Rattan', 'Kainth', 'Jassal', 'Vattu', 'Virpal', 'Rakhra', 'Purba', 'Gill',
                      'Rohilla', 'Pawar', 'Modi'
                    ])).sort().map(gotra => (
                      <option key={gotra} value={gotra} />
                    ))}
                  </datalist>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="flex flex-col">
                  <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('age', language) : 'Age'}</label>
                  <input type="number" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.age || ''} onChange={e => setFormData({...formData, age: e.target.value})} />
                </div>
                <div className="flex flex-col">
                  <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('birthdate', language) : 'Birthdate'}</label>
                  <input type="date" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.birthdate || ''} onChange={e => setFormData({...formData, birthdate: e.target.value})} />
                </div>
              </div>

              <div className="flex flex-col">
                <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('gender', language) : 'Gender'}</label>
                <select className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.gender || 'Male'} onChange={e => setFormData({...formData, gender: e.target.value as Gender})}>
                  <option value="Male">{language ? t('male', language) : 'Male'}</option>
                  <option value="Female">{language ? t('female', language) : 'Female'}</option>
                  <option value="Other">{language ? t('other', language) : 'Other'}</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('address', language) : 'Address / Origins'}</label>
                <input type="text" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="flex flex-col">
                  <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('latitude', language) : 'Latitude (opt)'}</label>
                  <input type="text" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.latitude || ''} onChange={handleLatitudeChange} onPaste={handleLocationPaste} />
                </div>
                <div className="flex flex-col">
                  <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('longitude', language) : 'Longitude (opt)'}</label>
                  <input type="text" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.longitude || ''} onChange={handleLongitudeChange} onPaste={handleLocationPaste} />
                </div>
              </div>

              <div className="flex flex-col">
                <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('portrait', language) : 'Portrait (Image)'}</label>
                <input type="file" accept="image/*" className="w-full max-w-full overflow-hidden text-ellipsis mt-1 text-xs sm:text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#8b5a2b] file:text-[#fdf5e6] hover:file:bg-[#a0522d] cursor-pointer" onChange={handleImageUpload} />
                {formData.mainImage && (
                  <img src={formData.mainImage} alt="Preview" className="mt-3 w-20 h-20 sm:w-24 sm:h-24 object-cover ornate-border rounded-md shadow-md" />
                )}
              </div>

              <div className="flex flex-col">
                <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('description', language) : 'Chronicle / Description'}</label>
                <textarea className="w-full max-w-full box-border resize-none border-2 border-[#8b5a2b] bg-transparent rounded-md p-2 outline-none focus:bg-[#f4ecd8] transition-colors min-h-[70px] text-sm" value={formData.bodyDescription || ''} onChange={e => setFormData({...formData, bodyDescription: e.target.value})}></textarea>
              </div>

              <div className="flex flex-col">
                <label className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1 text-[#8b5a2b]">{language ? t('deathdate', language) : 'Death Date (opt)'}</label>
                <input type="date" className="w-full box-border border-b-2 border-[#8b5a2b] bg-transparent p-2 outline-none focus:bg-[#f4ecd8] transition-colors" value={formData.deathdate || ''} onChange={e => setFormData({...formData, deathdate: e.target.value})} />
              </div>

              <div className="flex justify-end gap-3 mt-3 pt-3 border-t border-[#8b5a2b] border-opacity-30">
                {!initialData && step === 2 && (
                  <button type="button" onClick={() => setStep(1)} className="px-4 py-2 font-bold text-[#8b5a2b] bg-transparent border-2 border-[#8b5a2b] rounded-sm hover:bg-[#f4ecd8] transition-colors text-sm cursor-pointer">{language ? t('back', language) : 'Back'}</button>
                )}
                <button type="submit" className="px-5 py-2 font-bold text-[#fdf5e6] bg-[#8b5a2b] rounded-sm shadow-md hover:bg-[#6c421b] transition-colors uppercase tracking-widest text-sm cursor-pointer">{initialData ? (language ? t('saveDetails', language) : 'Save Details') : (language ? t('inscribe', language) : 'Inscribe')}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddMemberModal;
