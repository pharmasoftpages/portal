import { Show } from 'solid-js';
import { maskValue } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress } from '../types';
import { type StorefrontTemplateProps } from './shared';

/**
 * Shared UPFSDA mandatory regulatory disclosure panel.
 * Ensures every storefront template displays all required licence,
 * licensee, appointed pharmacist (photo + UPPC + validity), hours,
 * last-updated timestamp, and premises map disclosures cleanly.
 */
export function UpfsdaCompliance(
  props: Pick<StorefrontTemplateProps, 'info' | 'perms' | 'lang' | 'labels' | 'formatDate' | 'mapEmbedUrl'> & {
    compact?: boolean;
  },
) {
  const hi = () => props.lang === 'hi';
  const pharmacist = () => titleCaseText(props.info.pharmacist_name);
  const licNo = () =>
    props.info.license_number.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.license_number)
        : props.info.license_number
      : '—';
  const licForm = () =>
    !props.perms.maskSensitiveFields && props.info.license_form_type.trim()
      ? props.info.license_form_type
      : '';
  const licValid = () =>
    !props.perms.maskSensitiveFields && props.info.license_valid_upto.trim()
      ? props.formatDate(props.info.license_valid_upto)
      : '';
  const licensee = () =>
    props.info.licensee_name.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.licensee_name)
        : titleCaseText(props.info.licensee_name)
      : '';
  const pharmReg = () =>
    props.info.pharmacist_reg_no.trim()
      ? props.perms.maskSensitiveFields
        ? maskValue(props.info.pharmacist_reg_no)
        : props.info.pharmacist_reg_no
      : '';
  const pharmValid = () =>
    !props.perms.maskSensitiveFields && props.info.pharmacist_valid_upto.trim()
      ? props.formatDate(props.info.pharmacist_valid_upto)
      : '';
  const address = () => {
    const raw = formatFullAddress(props.info);
    return props.perms.maskSensitiveFields ? maskValue(raw) : titleCaseText(raw);
  };
  const mapsUrl = () => buildGoogleMapsUrl(props.info);

  return (
    <section
      class={`upfsda-comp ${props.compact ? 'upfsda-comp-compact' : ''}`}
      aria-label={hi() ? 'अनिवार्य UPFSDA विवरण' : 'Mandatory UPFSDA compliance details'}
    >
      <div class="upfsda-comp-head">
        <strong>{hi() ? 'अनिवार्य लाइसेंस व फ़ार्मासिस्ट विवरण' : 'Licence & Pharmacist Details'}</strong>
        <Show when={props.info.last_updated.trim()}>
          <span>
            {props.labels.updated}: {props.formatDate(props.info.last_updated)}
          </span>
        </Show>
      </div>

      <div class="upfsda-comp-pharm">
        <Show
          when={props.info.pharmacist_photo_url}
          fallback={
            <div class="upfsda-comp-avatar" aria-hidden="true">
              {(pharmacist() || 'P').charAt(0).toUpperCase()}
            </div>
          }
        >
          <img
            class={props.perms.blurPhoto ? 'blurred' : ''}
            src={props.info.pharmacist_photo_url}
            alt={pharmacist() || props.labels.pharmacist}
          />
        </Show>
        <div class="upfsda-comp-pharm-info">
          <small>{props.labels.pharmacist}</small>
          <strong>{pharmacist() || '—'}</strong>
          <Show when={pharmReg()}>
            <span>UPPC: {pharmReg()}</span>
          </Show>
          <Show when={pharmValid()}>
            <span>
              {hi() ? 'वैधता' : 'Valid Upto'}: {pharmValid()}
            </span>
          </Show>
        </div>
      </div>

      <dl class="upfsda-comp-grid">
        <div>
          <dt>{props.labels.drugLicense}</dt>
          <dd>
            {licNo()}
            <Show when={licForm()}>
              <em> ({licForm()})</em>
            </Show>
          </dd>
        </div>
        <Show when={licValid()}>
          <div>
            <dt>{props.labels.licenseValidUpto}</dt>
            <dd>{licValid()}</dd>
          </div>
        </Show>
        <Show when={licensee()}>
          <div>
            <dt>{props.labels.licensee}</dt>
            <dd>{licensee()}</dd>
          </div>
        </Show>
        <Show when={props.info.store_hours.trim()}>
          <div>
            <dt>{props.labels.openingHours}</dt>
            <dd>{props.info.store_hours}</dd>
          </div>
        </Show>
      </dl>

      <Show when={address()}>
        <p class="upfsda-comp-addr">{address()}</p>
      </Show>

      <Show when={props.mapEmbedUrl}>
        <div class="upfsda-comp-map">
          <iframe
            src={props.mapEmbedUrl}
            title={address() || props.labels.getDirections}
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
          />
          <Show when={!props.perms.maskSensitiveFields && mapsUrl()}>
            <a href={mapsUrl()} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', 'align-items': 'center', gap: '4px' }}>
              {props.labels.getDirections}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </a>
          </Show>
        </div>
      </Show>
    </section>
  );
}
