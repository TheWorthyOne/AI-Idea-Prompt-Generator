import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { AlertCircle, ArrowUpRight, Laptop, Sparkles, Store } from 'lucide-react';
import { isTauriRuntime } from '../hooks/useStore';
import {
  BRICK_AND_MORTAR_CATEGORY,
  CATEGORIES,
  Category,
  GenerationRequestOptions,
  Idea,
  IdeaResponse,
  MOBILE_OS_OPTIONS,
  MobileOs,
  PLATFORM_FILTERS,
  PlatformFilter,
  SCOPES,
  ScopeFilter,
} from '../types';
import { getIdeaDisplayName } from '../utils/formatIdea';
import {
  BRICK_AND_MORTAR_COUNT,
  BUSINESS_TYPES,
  BusinessType,
  generateBrickAndMortarIdea,
} from '../utils/brickAndMortarIdeas';
import {
  CATALOG_COUNT,
  generateAiIdeaInBrowser,
  generateLocalIdeaInBrowser,
} from '../utils/localIdeas';

interface IdeaGeneratorProps {
  apiKey: string;
  aiModel: string;
  existingIdeas: Idea[];
  onIdeaGenerated: (idea: IdeaResponse, category: string) => void;
  onOpenSettings: () => void;
}

export function IdeaGenerator({
  apiKey,
  aiModel,
  existingIdeas,
  onIdeaGenerated,
  onOpenSettings,
}: IdeaGeneratorProps) {
  const [isBrickAndMortar, setIsBrickAndMortar] = useState(false);
  const [businessType, setBusinessType] = useState<BusinessType>('All Business Types');
  const [businessFocus, setBusinessFocus] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category>('All Categories');
  const [selectedScope, setSelectedScope] = useState<ScopeFilter>('Any Scope');
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformFilter>('Any Platform');
  const [selectedMobileOs, setSelectedMobileOs] = useState<MobileOs | ''>('');
  const [focusTwist, setFocusTwist] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasApiKey = Boolean(apiKey.trim());

  const handleModeChange = (brickAndMortar: boolean) => {
    setIsBrickAndMortar(brickAndMortar);
    setError(null);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);

    const excludeNames = Array.from(
      new Set(
        existingIdeas
          .flatMap((idea) => [idea.slug, idea.name, getIdeaDisplayName(idea)])
          .filter((v): v is string => Boolean(v && v.trim())),
      ),
    );

    try {
      if (isBrickAndMortar) {
        onIdeaGenerated(generateBrickAndMortarIdea(businessType, businessFocus, excludeNames), BRICK_AND_MORTAR_CATEGORY);
        return;
      }

      const options: GenerationRequestOptions = {
        category: selectedCategory,
        scope: selectedScope,
        platformFilter: selectedPlatform,
        mobileOs: selectedPlatform === 'Mobile' ? selectedMobileOs || undefined : undefined,
        focus: focusTwist,
        excludeNames,
        model: aiModel,
      };

      let idea: IdeaResponse;
      if (isTauriRuntime()) {
        idea = await invoke<IdeaResponse>('generate_idea', {
          ...options,
          apiKey: hasApiKey ? apiKey.trim() : null,
        });
      } else if (hasApiKey) {
        idea = await generateAiIdeaInBrowser(apiKey, options);
      } else {
        idea = generateLocalIdeaInBrowser(options);
      }

      onIdeaGenerated(idea, idea.category ?? selectedCategory);
    } catch (err) {
      console.error('Generation error:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="generator-panel" aria-labelledby="generator-title">
      <div className="generator-heading">
        <div className="generator-icon">
          <Sparkles aria-hidden="true" />
        </div>
        <div>
          <p className="panel-kicker">The idea desk</p>
          <h2 id="generator-title">Shape your next direction</h2>
        </div>
      </div>

      <div className="generator-fields">
        <div className="generator-modes" role="group" aria-label="Idea type">
          <button type="button" aria-pressed={!isBrickAndMortar} disabled={isGenerating} onClick={() => handleModeChange(false)}>
            <Laptop aria-hidden="true" />
            <span>Software</span>
          </button>
          <button type="button" aria-pressed={isBrickAndMortar} disabled={isGenerating} onClick={() => handleModeChange(true)}>
            <Store aria-hidden="true" />
            <span>Brick & mortar</span>
          </button>
        </div>

        {isBrickAndMortar ? (
          <>
            <p className="business-mode-intro">
              <strong>{BRICK_AND_MORTAR_COUNT} local business ideas</strong> you can start with everyday skills or learn as you go. Check local permits before opening.
            </p>
            <label className="field-label" htmlFor="business-type">
              Business type
            </label>
            <select
              id="business-type"
              className="category-select"
              value={businessType}
              onChange={(event) => setBusinessType(event.target.value as BusinessType)}
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </>
        ) : (
          <>
            <label className="field-label" htmlFor="idea-category">
              Domain or industry
            </label>
            <select
              id="idea-category"
              className="category-select"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value as Category)}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <div className="generator-filter-row">
              <div>
                <label className="field-label" htmlFor="idea-scope">Build scope</label>
                <select
                  id="idea-scope"
                  className="category-select compact-select"
                  value={selectedScope}
                  onChange={(event) => setSelectedScope(event.target.value as ScopeFilter)}
                >
                  {SCOPES.map((scope) => (
                    <option key={scope} value={scope}>{scope}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="idea-platform">Platform</label>
                <select
                  id="idea-platform"
                  className="category-select compact-select"
                  value={selectedPlatform}
                  onChange={(event) => setSelectedPlatform(event.target.value as PlatformFilter)}
                >
                  {PLATFORM_FILTERS.map((platform) => (
                    <option key={platform} value={platform}>{platform}</option>
                  ))}
                </select>
              </div>
              {selectedPlatform === 'Mobile' && (
                <div className="mobile-os-field">
                  <label className="field-label" htmlFor="idea-mobile-os">Mobile OS</label>
                  <select
                    id="idea-mobile-os"
                    className="category-select compact-select"
                    value={selectedMobileOs}
                    onChange={(event) => setSelectedMobileOs(event.target.value as MobileOs | '')}
                  >
                    <option value="">Any mobile OS</option>
                    {MOBILE_OS_OPTIONS.map((os) => (
                      <option key={os} value={os}>{os}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </>
        )}

        <div className="focus-field-group">
          <label className="field-label" htmlFor="idea-focus">
            {isBrickAndMortar ? 'What interests you?' : 'Focus or audience twist'} <span className="optional-label">Optional</span>
          </label>
          <input
            id="idea-focus"
            type="text"
            className="focus-input"
            value={isBrickAndMortar ? businessFocus : focusTwist}
            onChange={(event) => (isBrickAndMortar ? setBusinessFocus : setFocusTwist)(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !isGenerating) {
                event.preventDefault();
                handleGenerate();
              }
            }}
            placeholder={isBrickAndMortar ? 'e.g. candy, used books, party rentals...' : 'e.g. offline-first, medical students, small teams...'}
          />
        </div>

        <p className="generator-hint">
          Automatically avoids repeating concepts already saved in your notebook.
        </p>

        {error && (
          <div className="error-message" role="alert">
            <AlertCircle aria-hidden="true" />
            <div>
              <p>{error}</p>
              {(error.toLowerCase().includes('api') || error.toLowerCase().includes('401')) && (
                <button type="button" onClick={onOpenSettings} className="error-action">
                  Check API settings
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="generate-button"
        >
          {isGenerating ? (
            <>
              <span className="button-spinner" aria-hidden="true" />
              Drafting a fresh concept...
            </>
          ) : (
            <>
              <span>{isBrickAndMortar ? 'Generate business idea' : hasApiKey ? 'Generate custom idea with Claude' : 'Generate fresh idea'}</span>
              <ArrowUpRight aria-hidden="true" />
            </>
          )}
        </button>
        <p className="privacy-note">
          {isBrickAndMortar
            ? 'Offline catalog · No API key needed.'
            : hasApiKey
              ? 'Using your Anthropic key · Clear key in Settings anytime for offline catalog mode.'
              : `Offline mode · Pulling from ${CATALOG_COUNT} curated product concepts.`}
        </p>
      </div>
    </section>
  );
}
