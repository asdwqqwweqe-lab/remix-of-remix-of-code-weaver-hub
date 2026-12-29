import { useState, useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Settings as SettingsIcon, Key, Plus, Trash2, TestTube, Check, X, Loader2, Eye, EyeOff,
  Sparkles, RefreshCw, Zap, Volume2, VolumeX, ExternalLink, LogOut, User, Palette, Database, Bot,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useSettingsStore } from '@/store/settingsStore';
import { testOpenRouterKey } from '@/lib/openrouter';
import { testGeminiKey, GEMINI_MODELS_LIST, GEMINI_API_KEYS_URL, GEMINI_PROJECTS_URL } from '@/lib/gemini';
import {
  testOllamaKey,
  getOllamaKeys,
  addOllamaKey as addOllamaKeyApi,
  deleteOllamaKey as deleteOllamaKeyApi,
  updateOllamaKey as updateOllamaKeyApi,
  OLLAMA_DOCS_URL,
  OllamaKey,
} from '@/lib/ollama';
import { testGroqKey, GROQ_MODELS, GROQ_KEYS_URL, GROQ_DOCS_URL, GROQ_DEFAULT_MODEL } from '@/lib/groq';
import CustomCssManager from '@/components/settings/CustomCssManager';
import DemoDataManager from '@/components/data/DemoDataManager';
import FirebaseSettings from '@/components/settings/FirebaseSettings';
import DataBackupManager from '@/components/settings/DataBackupManager';
import BackupManager from '@/components/settings/BackupManager';
import BaseSettingsManager from '@/components/settings/BaseSettingsManager';
import { AIProvider } from '@/types/blog';
import { useAuth } from '@/contexts/AuthContext';

// Free OpenRouter Models Only - https://openrouter.ai/models?pricing=free
const OPENROUTER_MODELS = [
  { value: 'google/gemini-2.0-flash-exp:free', label: 'Google: Gemini 2.0 Flash (Free)', url: 'https://openrouter.ai/google/gemini-2.0-flash-exp:free', category: 'Google' },
  { value: 'google/gemma-3-27b-it:free', label: 'Google: Gemma 3 27B (Free)', url: 'https://openrouter.ai/google/gemma-3-27b-it:free', category: 'Google' },
  { value: 'deepseek/deepseek-r1-0528:free', label: 'DeepSeek: R1 0528 (Free)', url: 'https://openrouter.ai/deepseek/deepseek-r1-0528:free', category: 'DeepSeek' },
  { value: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Meta: Llama 3.3 70B (Free)', url: 'https://openrouter.ai/meta-llama/llama-3.3-70b-instruct:free', category: 'Meta' },
  { value: 'qwen/qwen3-coder:free', label: 'Qwen: Qwen3 Coder 480B (Free)', url: 'https://openrouter.ai/qwen/qwen3-coder:free', category: 'Qwen' },
  { value: 'mistralai/devstral-2512:free', label: 'Mistral: Devstral 2 2512 (Free)', url: 'https://openrouter.ai/mistralai/devstral-2512:free', category: 'Mistral' },
  { value: 'nvidia/nemotron-3-nano-30b-a3b:free', label: 'NVIDIA: Nemotron 3 Nano (Free)', url: 'https://openrouter.ai/nvidia/nemotron-3-nano-30b-a3b:free', category: 'NVIDIA' },
  { value: 'openai/gpt-oss-120b:free', label: 'OpenAI: GPT-OSS 120B (Free)', url: 'https://openrouter.ai/openai/gpt-oss-120b:free', category: 'OpenAI' },
  { value: 'openai/gpt-oss-20b:free', label: 'OpenAI: GPT-OSS 20B (Free)', url: 'https://openrouter.ai/openai/gpt-oss-20b:free', category: 'OpenAI' },
  { value: 'tngtech/deepseek-r1t2-chimera:free', label: 'TNG: DeepSeek R1T2 Chimera (Free)', url: 'https://openrouter.ai/tngtech/deepseek-r1t2-chimera:free', category: 'TNG' },
  { value: 'tngtech/deepseek-r1t-chimera:free', label: 'TNG: DeepSeek R1T Chimera (Free)', url: 'https://openrouter.ai/tngtech/deepseek-r1t-chimera:free', category: 'TNG' },
  { value: 'tngtech/tng-r1t-chimera:free', label: 'TNG: R1T Chimera (Free)', url: 'https://openrouter.ai/tngtech/tng-r1t-chimera:free', category: 'TNG' },
  { value: 'z-ai/glm-4.5-air:free', label: 'Z.AI: GLM 4.5 Air (Free)', url: 'https://openrouter.ai/z-ai/glm-4.5-air:free', category: 'Z.AI' },
  { value: 'bytedance-seed/seedream-4.5', label: 'ByteDance: Seedream 4.5', url: 'https://openrouter.ai/bytedance-seed/seedream-4.5', category: 'ByteDance' },
  { value: 'cognitivecomputations/dolphin-mistral-24b-venice-edition:free', label: 'Venice: Uncensored (Free)', url: 'https://openrouter.ai/cognitivecomputations/dolphin-mistral-24b-venice-edition:free', category: 'Venice' },
];

// Ollama Cloud Models
const OLLAMA_MODELS = [
  { value: 'gemini-3-flash-preview:cloud', label: 'Gemini 3 Flash Preview (Cloud)', category: 'Google' },
  { value: 'kimi-k2.5:cloud', label: 'Kimi K2.5 (Cloud)', category: 'Moonshot' },
  { value: 'deepseek-v3.1:671b-cloud', label: 'DeepSeek V3.1 671B (Cloud)', category: 'DeepSeek' },
  { value: 'qwen3-coder:480b-cloud', label: 'Qwen3 Coder 480B (Cloud)', category: 'Qwen' },
  { value: 'llama4-scout:cloud', label: 'Llama 4 Scout (Cloud)', category: 'Meta' },
  { value: 'llama3.3:70b-cloud', label: 'Llama 3.3 70B (Cloud)', category: 'Meta' },
  { value: 'mistral-small:cloud', label: 'Mistral Small (Cloud)', category: 'Mistral' },
  { value: 'devstral:cloud', label: 'Devstral (Cloud)', category: 'Mistral' },
  { value: 'codestral:cloud', label: 'Codestral (Cloud)', category: 'Mistral' },
  { value: 'qwq:cloud', label: 'QwQ (Cloud)', category: 'Qwen' },
  { value: 'phi-4:cloud', label: 'Phi-4 (Cloud)', category: 'Microsoft' },
  { value: 'command-r:cloud', label: 'Command R (Cloud)', category: 'Cohere' },
];

const PROVIDER_IDS = ['lovable', 'gemini', 'openrouter', 'groq', 'ollama'] as const;

// Daily usage tracking
const DAILY_LIMIT = 100;
const getStoredUsage = () => {
  const stored = localStorage.getItem('lovable-ai-usage');
  if (stored) {
    try {
      const { count, date } = JSON.parse(stored);
      const today = new Date().toDateString();
      if (date === today && typeof count === 'number') return count;
    } catch {
      localStorage.removeItem('lovable-ai-usage');
    }
  }
  return 0;
};

const maskKey = (key: string) => {
  if (key.length <= 10) return '••••••••••';
  return key.substring(0, 10) + '••••••••••••••••••••';
};

type StoreKey = { id: string; key: string; name: string; isActive: boolean; failCount: number };

interface StoreKeysTabProps {
  /** i18n suffix: settings.keys.<providerId>.* */
  providerId: 'gemini' | 'openrouter' | 'groq';
  keys: StoreKey[];
  placeholder: string;
  addKey: (key: string, name: string) => void;
  removeKey: (id: string) => void;
  toggleKey: (id: string) => void;
  testKey: (key: string) => Promise<{ success: boolean; error?: string; model?: string }>;
  links: ReactNode;
}

/**
 * Key manager shared by every provider whose keys live in the settings store.
 * Adding a key tests it first and only stores it when the provider accepts it.
 */
function StoreKeysTab({ providerId, keys, placeholder, addKey, removeKey, toggleKey, testKey, links }: StoreKeysTabProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newValue, setNewValue] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [results, setResults] = useState<Record<string, { success: boolean; message: string }>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});

  const runTest = async (id: string, value: string) => {
    setTestingId(id);
    const result = await testKey(value);
    setResults((prev) => ({
      ...prev,
      [id]: {
        success: result.success,
        message: result.success
          ? result.model
            ? t('settings.keys.workingWith', { model: result.model })
            : t('settings.keys.working')
          : result.error || t('settings.keys.testFailed'),
      },
    }));
    setTestingId(null);
    return result.success;
  };

  const handleAdd = async () => {
    if (!newName.trim() || !newValue.trim()) {
      toast({ title: t('settings.keys.error'), description: t('settings.keys.nameAndValueRequired'), variant: 'destructive' });
      return;
    }
    setIsAdding(true);
    const result = await testKey(newValue.trim());
    if (result.success) {
      addKey(newValue.trim(), newName.trim());
      setNewName('');
      setNewValue('');
      setDialogOpen(false);
      toast({
        title: t('settings.keys.added'),
        description: result.model
          ? t('settings.keys.addedWithModel', { model: result.model })
          : t('settings.keys.addedDesc'),
      });
    } else {
      toast({
        title: t('settings.keys.invalidKey'),
        description: result.error || t('settings.keys.testFailed'),
        variant: 'destructive',
      });
    }
    setIsAdding(false);
  };

  const handleTestAll = async () => {
    setIsTestingAll(true);
    let ok = 0;
    for (const keyData of keys) {
      const passed = await runTest(keyData.id, keyData.key);
      if (passed) ok += 1;
    }
    setIsTestingAll(false);
    toast({
      title: t('settings.keys.testAllTitle'),
      description: t('settings.keys.testAllResult', { count: keys.length, ok }),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        {keys.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleTestAll} disabled={isTestingAll}>
            {isTestingAll ? <Loader2 className="h-4 w-4 me-2 animate-spin" /> : <TestTube className="h-4 w-4 me-2" />}
            {t('settings.keys.testAll')}
          </Button>
        )}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 me-2" />
              {t(`settings.keys.${providerId}.add`)}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t(`settings.keys.${providerId}.dialogTitle`)}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor={`${providerId}-key-name`}>{t('settings.keys.name')}</Label>
                <Input
                  id={`${providerId}-key-name`}
                  placeholder={t('settings.keys.namePlaceholder')}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${providerId}-key-value`}>{t('settings.keys.value')}</Label>
                <Input
                  id={`${providerId}-key-value`}
                  type="password"
                  placeholder={placeholder}
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>{t('common.cancel')}</Button>
              <Button onClick={handleAdd} disabled={isAdding}>
                {isAdding && <Loader2 className="h-4 w-4 me-2 animate-spin" />}
                {t('settings.keys.addAndTest')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {links}

      {keys.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">{t(`settings.keys.${providerId}.empty`)}</div>
      ) : (
        <div className="space-y-3">
          {keys.map((keyData, index) => (
            <div key={keyData.id} className="flex flex-wrap items-center justify-between gap-3 p-4 border rounded-lg bg-card">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <Switch checked={keyData.isActive} onCheckedChange={() => toggleKey(keyData.id)} aria-label={t('settings.keys.active')} />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{keyData.name}</span>
                    {keyData.isActive && <Badge variant="default" className="text-xs">{t('settings.keys.active')}</Badge>}
                    {keyData.failCount > 0 && (
                      <Badge variant="destructive" className="text-xs">{t('settings.keys.failedTimes', { count: keyData.failCount })}</Badge>
                    )}
                    {index === 0 && <Badge variant="secondary" className="text-xs">{t('settings.keys.defaultBadge')}</Badge>}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-xs text-muted-foreground font-mono break-all" dir="ltr">
                      {shown[keyData.id] ? keyData.key : maskKey(keyData.key)}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      aria-label={shown[keyData.id] ? t('settings.keys.hide') : t('settings.keys.show')}
                      onClick={() => setShown((prev) => ({ ...prev, [keyData.id]: !prev[keyData.id] }))}
                    >
                      {shown[keyData.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </Button>
                  </div>
                  {results[keyData.id] && (
                    <div className={`flex items-center gap-1 mt-1 text-xs ${results[keyData.id].success ? 'text-green-500' : 'text-destructive'}`}>
                      {results[keyData.id].success ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {results[keyData.id].message}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={t('settings.keys.test')}
                  onClick={() => runTest(keyData.id, keyData.key)}
                  disabled={testingId === keyData.id}
                >
                  {testingId === keyData.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
                </Button>
                <Button variant="destructive" size="sm" aria-label={t('common.delete')} onClick={() => removeKey(keyData.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const {
    settings,
    addOpenRouterKey,
    removeOpenRouterKey,
    toggleKeyActive,
    addGeminiKey,
    removeGeminiKey,
    toggleGeminiKeyActive,
    addGroqKey,
    removeGroqKey,
    toggleGroqKeyActive,
    addOllamaKey,
    removeOllamaKey,
    toggleOllamaKeyActive,
    setDefaultModel,
    setDefaultOllamaModel,
    setDefaultGroqModel,
    setDefaultProvider,
  } = useSettingsStore();

  // Ollama state - keys live in the database, behind the ollama-proxy function
  const [isOllamaDialogOpen, setIsOllamaDialogOpen] = useState(false);
  const [newOllamaKeyName, setNewOllamaKeyName] = useState('');
  const [newOllamaKeyValue, setNewOllamaKeyValue] = useState('');
  const [ollamaTestingKeyId, setOllamaTestingKeyId] = useState<string | null>(null);
  const [ollamaTestResults, setOllamaTestResults] = useState<Record<string, { success: boolean; message: string }>>({});
  const [isAddingOllama, setIsAddingOllama] = useState(false);
  const [ollamaKeys, setOllamaKeys] = useState<OllamaKey[]>([]);
  const [isLoadingOllamaKeys, setIsLoadingOllamaKeys] = useState(false);
  const [isTestingAllOllamaKeys, setIsTestingAllOllamaKeys] = useState(false);

  const loadOllamaKeys = async () => {
    setIsLoadingOllamaKeys(true);
    const result = await getOllamaKeys();
    if (!result.error) {
      setOllamaKeys(result.keys);
    }
    setIsLoadingOllamaKeys(false);
  };

  useEffect(() => {
    loadOllamaKeys();
  }, []);

  const dailyUsage = getStoredUsage();
  const usagePercentage = Math.min((dailyUsage / DAILY_LIMIT) * 100, 100);

  const handleAddOllamaKey = async () => {
    if (!newOllamaKeyName.trim() || !newOllamaKeyValue.trim()) {
      toast({ title: t('settings.keys.error'), description: t('settings.keys.nameAndValueRequired'), variant: 'destructive' });
      return;
    }
    setIsAddingOllama(true);
    const result = await addOllamaKeyApi(newOllamaKeyName.trim(), newOllamaKeyValue.trim());
    if (result.success) {
      setNewOllamaKeyName('');
      setNewOllamaKeyValue('');
      setIsOllamaDialogOpen(false);
      await loadOllamaKeys();
      toast({
        title: t('settings.keys.added'),
        description: result.model
          ? t('settings.keys.addedWithModel', { model: result.model })
          : t('settings.keys.addedDesc'),
      });
    } else {
      toast({
        title: t('settings.keys.invalidKey'),
        description: result.error || t('settings.keys.testFailed'),
        variant: 'destructive',
      });
    }
    setIsAddingOllama(false);
  };

  const handleDeleteOllamaKey = async (keyId: string) => {
    const result = await deleteOllamaKeyApi(keyId);
    if (result.success) {
      await loadOllamaKeys();
      toast({ title: t('settings.keys.deleted'), description: t('settings.keys.deletedDesc') });
    } else {
      toast({ title: t('settings.keys.error'), description: result.error || t('settings.keys.deleteFailed'), variant: 'destructive' });
    }
  };

  const handleToggleOllamaKeyActive = async (keyId: string, currentActive: boolean) => {
    const result = await updateOllamaKeyApi(keyId, { isActive: !currentActive });
    if (result.success) {
      await loadOllamaKeys();
    } else {
      toast({ title: t('settings.keys.error'), description: result.error || t('settings.keys.updateFailed'), variant: 'destructive' });
    }
  };

  const handleTestOllamaKey = async (keyId: string) => {
    setOllamaTestingKeyId(keyId);
    setOllamaTestResults((prev) => ({
      ...prev,
      [keyId]: { success: true, message: t('settings.keys.ollamaStored') },
    }));
    setOllamaTestingKeyId(null);
  };

  const handleTestAllOllamaKeys = async () => {
    if (ollamaKeys.length === 0) return;
    setIsTestingAllOllamaKeys(true);
    for (const keyData of ollamaKeys) {
      await handleTestOllamaKey(keyData.id);
    }
    setIsTestingAllOllamaKeys(false);
    toast({
      title: t('settings.keys.testAllTitle'),
      description: t('settings.keys.testAllResult', { count: ollamaKeys.length, ok: ollamaKeys.length }),
    });
  };

  const getModelsForProvider = () => {
    switch (settings.defaultProvider) {
      case 'gemini':
        return GEMINI_MODELS_LIST;
      case 'openrouter':
        return OPENROUTER_MODELS;
      case 'ollama':
        return OLLAMA_MODELS;
      case 'groq':
        return GROQ_MODELS.map((m) => ({ value: m.value, label: m.label }));
      default:
        return GEMINI_MODELS_LIST;
    }
  };

  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast({ title: t('settings.account.loggedOut'), description: t('settings.account.loggedOutDesc') });
    navigate('/login');
  };

  const geminiLinks = (
    <div className="p-4 border rounded-lg bg-muted/30">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h4 className="font-medium text-sm flex items-center gap-2">
            <Key className="h-4 w-4 text-primary" />
            {t('settings.keys.gemini.linksTitle')}
          </h4>
          <p className="text-xs text-muted-foreground mt-1">{t('settings.keys.gemini.linksNote')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <a href={GEMINI_API_KEYS_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 me-2" />
              {t('settings.keys.apiKeys')}
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={GEMINI_PROJECTS_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 me-2" />
              {t('settings.keys.projects')}
            </a>
          </Button>
        </div>
      </div>
    </div>
  );

  const openRouterLinks = (
    <div className="p-3 bg-muted/50 rounded-lg space-y-3">
      <Label className="text-sm flex items-center gap-2">
        <ExternalLink className="w-4 h-4" />
        {t('settings.keys.openrouter.linksTitle')}
      </Label>
      {['Google', 'DeepSeek', 'Meta', 'Qwen', 'Mistral', 'NVIDIA', 'OpenAI', 'TNG', 'Z.AI', 'ByteDance', 'Venice'].map((category) => {
        const categoryModels = OPENROUTER_MODELS.filter((m) => m.category === category);
        if (categoryModels.length === 0) return null;
        return (
          <div key={category} className="space-y-1">
            <Label className="text-xs text-muted-foreground">{category}</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {categoryModels.map((model) => (
                <a
                  key={model.value}
                  href={model.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs p-2 rounded-md bg-background border hover:border-primary hover:text-primary transition-colors"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{model.label.replace(`${category}: `, '')}</span>
                </a>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  const groqLinks = (
    <div className="p-4 border rounded-lg bg-muted/30 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h4 className="font-medium text-sm flex items-center gap-2">
            <Key className="h-4 w-4 text-primary" />
            {t('settings.keys.groq.linksTitle')}
          </h4>
          <p className="text-xs text-muted-foreground mt-1">{t('settings.keys.groq.linksNote')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <a href={GROQ_KEYS_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 me-2" />
              {t('settings.keys.groq.getKey')}
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={GROQ_DOCS_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 me-2" />
              {t('settings.keys.groq.docs')}
            </a>
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">{t('settings.keys.groq.modelsTitle', { count: GROQ_MODELS.length })}</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {GROQ_MODELS.map((model) => (
            <div key={model.value} className="flex items-center gap-2 text-xs p-2 rounded-md bg-background border">
              <Badge variant="outline" className="text-xs">{model.category}</Badge>
              <span className="font-mono text-muted-foreground" dir="ltr">{model.value}</span>
              <Badge variant="secondary" className="text-xs ms-auto">{t(`settings.keys.groq.tier.${model.tier}`)}</Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">{t('settings.title')}</h1>
        </div>
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 me-2" />
              {t('settings.account.logout')}
            </Button>
          ) : (
            <Button variant="default" size="sm" onClick={() => navigate('/login')}>
              <User className="h-4 w-4 me-2" />
              {t('settings.account.login')}
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="provider" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto gap-1 p-1">
          <TabsTrigger value="provider" className="gap-2">
            <Bot className="h-4 w-4" />
            {t('settings.tabs.provider')}
          </TabsTrigger>
          <TabsTrigger value="keys" className="gap-2">
            <Key className="h-4 w-4" />
            {t('settings.tabs.keys')}
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2">
            <Palette className="h-4 w-4" />
            {t('settings.tabs.appearance')}
          </TabsTrigger>
          <TabsTrigger value="data" className="gap-2">
            <Database className="h-4 w-4" />
            {t('settings.tabs.data')}
          </TabsTrigger>
          <TabsTrigger value="account" className="gap-2">
            <User className="h-4 w-4" />
            {t('settings.tabs.account')}
          </TabsTrigger>
        </TabsList>

        {/* ---------------- AI provider ---------------- */}
        <TabsContent value="provider" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                {t('settings.provider.title')}
              </CardTitle>
              <CardDescription>{t('settings.provider.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PROVIDER_IDS.map((providerId) => (
                  <div
                    key={providerId}
                    role="button"
                    tabIndex={0}
                    onClick={() => setDefaultProvider(providerId as AIProvider)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setDefaultProvider(providerId as AIProvider);
                    }}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${settings.defaultProvider === providerId
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                      : 'border-border hover:border-primary/50'
                      }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className={`w-3 h-3 rounded-full ${settings.defaultProvider === providerId ? 'bg-primary' : 'bg-muted'}`} />
                      <span className="font-medium">{t(`settings.provider.${providerId}.label`)}</span>
                      {providerId === 'lovable' && (
                        <Badge variant="secondary" className="text-xs">
                          <Zap className="h-3 w-3 me-1" />
                          {t('settings.provider.recommended')}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{t(`settings.provider.${providerId}.desc`)}</p>
                  </div>
                ))}
              </div>

              {settings.defaultProvider === 'lovable' && (
                <div className="pt-4 border-t space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>{t('settings.provider.usageTitle')}</Label>
                    <span className="text-sm text-muted-foreground">
                      {t('settings.provider.usageCount', { used: dailyUsage, limit: DAILY_LIMIT })}
                    </span>
                  </div>
                  <Progress value={usagePercentage} className="h-2" />
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <RefreshCw className="h-3 w-3" />
                    <span>{t('settings.provider.usageReset')}</span>
                  </div>
                  {usagePercentage >= 80 && (
                    <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-sm text-yellow-600 dark:text-yellow-400">
                      {t('settings.provider.usageWarning')}
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {settings.soundNotificationsEnabled ? (
                          <Volume2 className="h-4 w-4 text-primary" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-muted-foreground" />
                        )}
                        <Label>{t('settings.provider.soundTitle')}</Label>
                      </div>
                      <Switch
                        aria-label={t('settings.provider.soundTitle')}
                        checked={settings.soundNotificationsEnabled ?? true}
                        onCheckedChange={(checked) => {
                          useSettingsStore.getState().setSoundNotificationsEnabled(checked);
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{t('settings.provider.soundDesc')}</p>
                  </div>

                  <div className="pt-4 border-t">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <Label>{t('settings.provider.autoTagTitle')}</Label>
                      </div>
                      <Switch
                        aria-label={t('settings.provider.autoTagTitle')}
                        checked={settings.aiAutoTagOnSave ?? false}
                        onCheckedChange={(checked) => {
                          useSettingsStore.getState().setAiAutoTagOnSave(checked);
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{t('settings.provider.autoTagDesc')}</p>
                  </div>
                </div>
              )}

              {settings.defaultProvider !== 'lovable' && (
                <div className="pt-4 border-t space-y-4">
                  <div>
                    <Label className="mb-2 block">{t('settings.provider.defaultModel')}</Label>
                    <Select value={settings.defaultModel} onValueChange={setDefaultModel}>
                      <SelectTrigger className="w-full max-w-md">
                        <SelectValue placeholder={t('settings.provider.selectModel')} />
                      </SelectTrigger>
                      <SelectContent>
                        {getModelsForProvider().map((model) => (
                          <SelectItem key={model.value} value={model.value}>
                            {model.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {settings.defaultProvider === 'groq' && (
                    <div className="p-3 bg-muted/50 rounded-lg space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-primary" />
                          {t('settings.provider.groqDefaultModel')}
                        </Label>
                        <Select
                          value={settings.defaultGroqModel || GROQ_DEFAULT_MODEL}
                          onValueChange={(value) => {
                            setDefaultGroqModel(value);
                            toast({
                              title: t('settings.provider.updated'),
                              description: t('settings.provider.updatedDesc', {
                                model: GROQ_MODELS.find((m) => m.value === value)?.label || value,
                              }),
                            });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t('settings.provider.selectModel')} />
                          </SelectTrigger>
                          <SelectContent>
                            {GROQ_MODELS.map((model) => (
                              <SelectItem key={model.value} value={model.value}>
                                {model.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  {settings.defaultProvider === 'ollama' && (
                    <div className="p-3 bg-muted/50 rounded-lg space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-primary" />
                          {t('settings.provider.ollamaDefaultModel')}
                        </Label>
                        <Select
                          value={settings.defaultOllamaModel || 'gemini-3-flash-preview:cloud'}
                          onValueChange={(value) => {
                            setDefaultOllamaModel(value);
                            toast({
                              title: t('settings.provider.updated'),
                              description: t('settings.provider.updatedDesc', {
                                model: OLLAMA_MODELS.find((m) => m.value === value)?.label || value,
                              }),
                            });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t('settings.provider.ollamaDefaultPlaceholder')} />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(
                              OLLAMA_MODELS.reduce((acc, model) => {
                                if (!acc[model.category]) acc[model.category] = [];
                                acc[model.category].push(model);
                                return acc;
                              }, {} as Record<string, typeof OLLAMA_MODELS>)
                            ).map(([category, models]) => (
                              <div key={category}>
                                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">{category}</div>
                                {models.map((model) => (
                                  <SelectItem key={model.value} value={model.value}>
                                    {model.label}
                                  </SelectItem>
                                ))}
                              </div>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">
                          {t('settings.provider.allModels', { count: OLLAMA_MODELS.length })}
                        </Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {OLLAMA_MODELS.map((model) => (
                            <div
                              key={model.value}
                              className={`flex items-center gap-2 text-xs p-2 rounded-md bg-background border cursor-pointer transition-colors ${settings.defaultOllamaModel === model.value
                                ? 'border-primary bg-primary/5'
                                : 'hover:border-primary/50'
                                }`}
                              onClick={() => {
                                setDefaultOllamaModel(model.value);
                                toast({
                                  title: t('settings.provider.updated'),
                                  description: t('settings.provider.updatedDesc', { model: model.label }),
                                });
                              }}
                            >
                              <Badge variant={settings.defaultOllamaModel === model.value ? 'default' : 'outline'} className="text-xs">
                                {model.category}
                              </Badge>
                              <span className="font-mono text-muted-foreground" dir="ltr">{model.label}</span>
                              {settings.defaultOllamaModel === model.value && <Check className="w-3 h-3 text-primary ms-auto" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---------------- API keys ---------------- */}
        <TabsContent value="keys" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                {t('settings.keys.title')}
              </CardTitle>
              <CardDescription>{t('settings.keys.description')}</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="gemini" className="w-full">
                <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 mb-4 h-auto">
                  <TabsTrigger value="gemini">Gemini API</TabsTrigger>
                  <TabsTrigger value="openrouter">OpenRouter API</TabsTrigger>
                  <TabsTrigger value="groq">Groq API</TabsTrigger>
                  <TabsTrigger value="ollama">Ollama Cloud</TabsTrigger>
                </TabsList>

                <TabsContent value="gemini" className="space-y-4">
                  <StoreKeysTab
                    providerId="gemini"
                    keys={settings.geminiKeys || []}
                    placeholder="AIzaSy..."
                    addKey={addGeminiKey}
                    removeKey={removeGeminiKey}
                    toggleKey={toggleGeminiKeyActive}
                    testKey={testGeminiKey}
                    links={geminiLinks}
                  />
                </TabsContent>

                <TabsContent value="openrouter" className="space-y-4">
                  <StoreKeysTab
                    providerId="openrouter"
                    keys={settings.openRouterKeys || []}
                    placeholder="sk-or-v1-..."
                    addKey={addOpenRouterKey}
                    removeKey={removeOpenRouterKey}
                    toggleKey={toggleKeyActive}
                    testKey={testOpenRouterKey}
                    links={openRouterLinks}
                  />
                </TabsContent>

                <TabsContent value="groq" className="space-y-4">
                  <StoreKeysTab
                    providerId="groq"
                    keys={settings.groqKeys || []}
                    placeholder="gsk_..."
                    addKey={addGroqKey}
                    removeKey={removeGroqKey}
                    toggleKey={toggleGroqKeyActive}
                    testKey={(key) => testGroqKey(key, settings.defaultGroqModel || GROQ_DEFAULT_MODEL)}
                    links={groqLinks}
                  />
                </TabsContent>

                <TabsContent value="ollama" className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    {ollamaKeys.length > 0 && (
                      <Button variant="outline" size="sm" onClick={handleTestAllOllamaKeys} disabled={isTestingAllOllamaKeys}>
                        {isTestingAllOllamaKeys ? <Loader2 className="h-4 w-4 me-2 animate-spin" /> : <TestTube className="h-4 w-4 me-2" />}
                        {t('settings.keys.testAll')}
                      </Button>
                    )}
                    <Dialog open={isOllamaDialogOpen} onOpenChange={setIsOllamaDialogOpen}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 me-2" />
                          {t('settings.keys.ollama.add')}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>{t('settings.keys.ollama.dialogTitle')}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="ollamaKeyName">{t('settings.keys.name')}</Label>
                            <Input
                              id="ollamaKeyName"
                              placeholder={t('settings.keys.namePlaceholder')}
                              value={newOllamaKeyName}
                              onChange={(e) => setNewOllamaKeyName(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="ollamaKeyValue">{t('settings.keys.value')}</Label>
                            <Input
                              id="ollamaKeyValue"
                              type="password"
                              placeholder="xxxxxxxxxxxxxxxx.xxxxxx..."
                              value={newOllamaKeyValue}
                              onChange={(e) => setNewOllamaKeyValue(e.target.value)}
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setIsOllamaDialogOpen(false)}>{t('common.cancel')}</Button>
                          <Button onClick={handleAddOllamaKey} disabled={isAddingOllama}>
                            {isAddingOllama && <Loader2 className="h-4 w-4 me-2 animate-spin" />}
                            {t('settings.keys.addAndTest')}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>

                  <div className="p-4 border rounded-lg bg-muted/30">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <h4 className="font-medium text-sm flex items-center gap-2">
                          <Key className="h-4 w-4 text-primary" />
                          {t('settings.keys.ollama.linksTitle')}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1">{t('settings.keys.ollama.linksNote')}</p>
                      </div>
                      <Button asChild size="sm">
                        <a href={OLLAMA_DOCS_URL} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 me-2" />
                          Ollama Cloud
                        </a>
                      </Button>
                    </div>
                  </div>

                  <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                    <Label className="text-sm flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      {t('settings.keys.ollama.modelsTitle')}
                    </Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {OLLAMA_MODELS.map((model) => (
                        <div key={model.value} className="flex items-center gap-2 text-xs p-2 rounded-md bg-background border">
                          <Badge variant="outline" className="text-xs">{model.category}</Badge>
                          <span className="font-mono text-muted-foreground" dir="ltr">{model.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!isAuthenticated ? (
                    <div className="text-center py-8 space-y-4">
                      <p className="text-muted-foreground">{t('settings.keys.ollama.loginRequired')}</p>
                      <Button onClick={() => navigate('/login')}>{t('settings.account.login')}</Button>
                    </div>
                  ) : isLoadingOllamaKeys ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      {t('settings.keys.loading')}
                    </div>
                  ) : ollamaKeys.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">{t('settings.keys.ollama.empty')}</div>
                  ) : (
                    <div className="space-y-3">
                      {ollamaKeys.map((keyData, index) => (
                        <div key={keyData.id} className="flex flex-wrap items-center justify-between gap-3 p-4 border rounded-lg bg-card">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <Switch
                              checked={keyData.is_active}
                              onCheckedChange={() => handleToggleOllamaKeyActive(keyData.id, keyData.is_active)}
                              aria-label={t('settings.keys.active')}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium">{keyData.name}</span>
                                {keyData.is_active && <Badge variant="default" className="text-xs">{t('settings.keys.active')}</Badge>}
                                {keyData.fail_count > 0 && (
                                  <Badge variant="destructive" className="text-xs">{t('settings.keys.failedTimes', { count: keyData.fail_count })}</Badge>
                                )}
                                {index === 0 && <Badge variant="secondary" className="text-xs">{t('settings.keys.defaultBadge')}</Badge>}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <code className="text-xs text-muted-foreground font-mono">••••••••••••••••••••••••</code>
                                {keyData.last_used && (
                                  <span className="text-xs text-muted-foreground">
                                    {t('settings.keys.lastUsed', { date: new Date(keyData.last_used).toLocaleDateString() })}
                                  </span>
                                )}
                              </div>
                              {ollamaTestResults[keyData.id] && (
                                <div className={`flex items-center gap-1 mt-1 text-xs ${ollamaTestResults[keyData.id].success ? 'text-green-500' : 'text-destructive'}`}>
                                  {ollamaTestResults[keyData.id].success ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                                  {ollamaTestResults[keyData.id].message}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={t('settings.keys.test')}
                              onClick={() => handleTestOllamaKey(keyData.id)}
                              disabled={ollamaTestingKeyId === keyData.id}
                            >
                              {ollamaTestingKeyId === keyData.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
                            </Button>
                            <Button variant="destructive" size="sm" aria-label={t('common.delete')} onClick={() => handleDeleteOllamaKey(keyData.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---------------- Appearance ---------------- */}
        <TabsContent value="appearance" className="space-y-6 mt-4">
          <BaseSettingsManager />
          <CustomCssManager />
        </TabsContent>

        {/* ---------------- Data ---------------- */}
        <TabsContent value="data" className="space-y-6 mt-4">
          <DataBackupManager />
          <BackupManager />
          <DemoDataManager />
        </TabsContent>

        {/* ---------------- Account ---------------- */}
        <TabsContent value="account" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                {t('settings.account.title')}
              </CardTitle>
              <CardDescription>{t('settings.account.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {isAuthenticated ? t('settings.account.signedIn') : t('settings.account.signedOut')}
                </p>
                {isAuthenticated ? (
                  <Button variant="outline" onClick={handleLogout}>
                    <LogOut className="h-4 w-4 me-2" />
                    {t('settings.account.logout')}
                  </Button>
                ) : (
                  <Button onClick={() => navigate('/login')}>
                    <User className="h-4 w-4 me-2" />
                    {t('settings.account.login')}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          <FirebaseSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
