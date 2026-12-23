<template>
  <el-dialog v-model="visible" :title="txt.title" width="620px" class="provider-dialog" @closed="onClosed">
    <div v-if="hasCfEmail" class="cf-hint">
      <el-alert type="info" :closable="false" :title="txt.cfHint" show-icon/>
    </div>

    <div class="pd-block" :class="{ 'pd-disabled': hasCfEmail }">
      <div class="pd-row pd-row-top">
        <div class="pd-label">{{ txt.domain }}</div>
        <div class="pd-control">
          <el-select v-model="domain" size="small" style="width: 220px" @change="onDomainChange">
            <el-option v-for="d in domainList" :key="d" :label="d" :value="d"/>
          </el-select>
        </div>
      </div>

      <div class="pd-row">
        <div class="pd-label">
          {{ txt.aggregation }}
          <el-tooltip effect="dark" :content="txt.aggregationTip" placement="top">
            <Icon class="pd-q" icon="fe:warning" width="16" height="16"/>
          </el-tooltip>
        </div>
        <div class="pd-control">
          <el-switch v-model="aggregationEnabled" :active-value="1" :inactive-value="0"/>
        </div>
      </div>

      <div class="pd-row" v-if="!aggregationEnabled">
        <div class="pd-label">
          {{ txt.single }}
          <el-tooltip effect="dark" :content="txt.singleTip" placement="top">
            <Icon class="pd-q" icon="fe:warning" width="16" height="16"/>
          </el-tooltip>
        </div>
        <div class="pd-control">
          <el-select v-model="singleName" size="small" style="width: 160px">
            <el-option v-for="p in providerList" :key="p.key" :label="p.label" :value="p.key"/>
          </el-select>
        </div>
      </div>

      <div class="pd-cards">
        <div class="pd-card" v-for="p in providerList" :key="p.key">
          <div class="pd-card-main">
            <div class="pd-card-side">
              <div class="pd-card-title">
                <span class="pd-mark" :class="'pd-mark-' + p.key">{{ p.mark }}</span>
                <span class="pd-name">{{ p.label }}</span>
                <el-tooltip v-if="p.key === 'resend'" effect="dark" :content="txt.resendShared" placement="top">
                  <Icon class="pd-q" icon="fe:warning" width="16" height="16"/>
                </el-tooltip>
                <el-tooltip v-if="p.key === 'plunk'" effect="dark" :content="txt.plunkCcBcc" placement="top">
                  <Icon class="pd-q" icon="fe:warning" width="16" height="16"/>
                </el-tooltip>
                <el-tooltip v-if="p.key === 'ahasend'" effect="dark" :content="txt.ahasendPrice" placement="top">
                  <Icon class="pd-q" icon="fe:warning" width="16" height="16"/>
                </el-tooltip>
              </div>
              <div class="pd-card-meta">
                <span>{{ txt.priority }}</span>
                <el-input-number v-model="cfg[p.key].priority" :min="1" :max="99" size="small" controls-position="right" style="width: 74px" :disabled="!aggregationEnabled"/>
              </div>
              <div class="pd-card-meta">
                <span>{{ txt.enable }}</span>
                <el-switch v-model="cfg[p.key].enabled" :active-value="1" :inactive-value="0" :disabled="!aggregationEnabled"/>
              </div>
            </div>
            <div class="pd-card-fields" :class="p.key === 'ahasend' ? 'pd-fields-ahasend' : ''">
              <template v-if="p.key === 'ahasend'">
                <div class="pd-field-label">{{ txt.ahasendAccountId }}</div>
                <el-input v-model="cfg[p.key].accountId" size="small" class="pd-field-gap" :placeholder="txt.ahasendAccountPlaceholder"/>
              </template>
              <el-input v-model="cfg[p.key].token" size="small" type="password" show-password
                        :class="p.key === 'ahasend' ? 'pd-token-gap' : ''"
                        :placeholder="`${txt.apiKeyToken} ${cfg[p.key].configured ? txt.tokenKeep : txt.tokenEmpty}`"/>
              <template v-if="p.key !== 'ahasend'">
                <div class="pd-field-label pd-field-label-gap">{{ txt.webhookUrl }}</div>
                <div class="pd-webhook-inline">
                  <el-input :model-value="webhookUrl(p.key)" size="small" readonly class="pd-webhook-input"/>
                  <el-button size="small" @click="copy(webhookUrl(p.key))">{{ txt.copy }}</el-button>
                  <span v-if="aggregationEnabled" class="pd-usage">
                    <span class="pd-usage-cell"><i class="pd-usage-label">{{ txt.usageDay }}</i><span class="pd-usage-num">{{ usageCellText(p.key, 'day') }}</span></span>
                    <span class="pd-usage-cell"><i class="pd-usage-label">{{ txt.usageMonth }}</i><span class="pd-usage-num">{{ usageCellText(p.key, 'month') }}</span></span>
                  </span>
                </div>
              </template>
            </div>
          </div>
          <div v-if="p.key === 'ahasend'" class="pd-card-foot">
            <div class="pd-field-label">{{ txt.webhookUrl }}</div>
            <div class="pd-webhook-inline">
              <el-input :model-value="webhookUrl(p.key)" size="small" readonly class="pd-webhook-input"/>
              <el-button size="small" @click="copy(webhookUrl(p.key))">{{ txt.copy }}</el-button>
              <span v-if="aggregationEnabled" class="pd-usage">
                <span class="pd-usage-cell"><i class="pd-usage-label">{{ txt.usageDay }}</i><span class="pd-usage-num">{{ usageCellText(p.key, 'day') }}</span></span>
                <span class="pd-usage-cell"><i class="pd-usage-label">{{ txt.usageMonth }}</i><span class="pd-usage-num">{{ usageCellText(p.key, 'month') }}</span></span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="pd-note pd-webhook-note">{{ txt.webhookNote }}</div>
      <div class="pd-note pd-webhook-doc">{{ txt.webhookDoc }}<a href="https://blog.aiku.men/jishu/1268.html" target="_blank" rel="noopener noreferrer">https://blog.aiku.men/jishu/1268.html</a></div>
    </div>

    <el-collapse class="pd-dns" v-model="dnsOpen">
      <el-collapse-item name="dns">
        <template #title>
          <span class="pd-dns-title-wrap">
            <span>{{ txt.dnsTitle }}</span>
            <a class="pd-dns-doc" href="https://blog.aiku.men/jishu/1301.html" target="_blank" rel="noopener noreferrer" @click.stop>https://blog.aiku.men/jishu/1301.html</a>
          </span>
        </template>
        <div class="pd-note pd-dns-tip">{{ txt.dnsTip }}</div>
        <div class="pd-dns-block">
          <div class="pd-dns-label">SPF</div>
          <div class="pd-note">{{ txt.spfDesc }}</div>
          <el-input v-model="spfInput" type="textarea" :rows="2" :placeholder="txt.spfPlaceholder"/>
          <div class="pd-dns-actions">
            <el-button size="small" type="primary" @click="genSpf">{{ txt.generate }}</el-button>
          </div>
          <el-input v-model="spfOutput" type="textarea" :rows="2" readonly :placeholder="txt.resultPlaceholder"/>
          <el-button v-if="spfOutput" size="small" @click="copy(spfOutput)">{{ txt.copyResult }}</el-button>
          <div v-if="spfOverLimit" class="pd-error">{{ txt.overLimit }}</div>
        </div>
        <div class="pd-dns-block">
          <div class="pd-dns-label">DMARC</div>
          <div class="pd-note">{{ txt.dmarcDesc }}</div>
          <el-input v-model="dmarcInput" type="textarea" :rows="2" :placeholder="txt.dmarcPlaceholder"/>
          <div class="pd-dns-actions">
            <el-button size="small" type="primary" @click="genDmarc">{{ txt.generate }}</el-button>
          </div>
          <el-input v-model="dmarcOutput" type="textarea" :rows="2" readonly :placeholder="txt.resultPlaceholder"/>
          <el-button v-if="dmarcOutput" size="small" @click="copy(dmarcOutput)">{{ txt.copyResult }}</el-button>
        </div>
        <div class="pd-note pd-dns-foot">{{ txt.dnsFoot }}</div>
      </el-collapse-item>
    </el-collapse>

    <template #footer>
      <el-button @click="visible = false">{{ txt.cancel }}</el-button>
      <el-button type="primary" :loading="saving" :disabled="hasCfEmail" @click="save">{{ txt.save }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';
import { providerUsage, providerWebhookSecret } from '@/request/setting.js';

const { t } = useI18n();

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  setting: { type: Object, required: true },
  domainList: { type: Array, default: () => [] },
  hasCfEmail: { type: Boolean, default: false },
  jwtSecret: { type: String, default: '' },
  onSave: { type: Function, required: true }
});
const emit = defineEmits(['update:modelValue']);

const visible = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v)
});

const txt = computed(() => ({
  title: t('providerTitle'), domain: t('providerDomain'), aggregation: t('providerAggregation'),
  aggregationTip: t('providerAggregationTip'),
  single: t('providerSingle'), singleTip: t('providerSingleTip'),
  provider: t('providerProvider'), enable: t('providerEnable'), priority: t('providerPriority'),
  token: t('providerToken'), usage: t('providerUsage'),
  usageDay: t('providerUsageDay'), usageMonth: t('providerUsageMonth'),
  resendShared: t('providerResendShared'),
  plunkCcBcc: t('providerPlunkCcBcc'),
  ahasendPrice: t('providerAhasendPrice'),
  ahasendAccountId: t('providerAhasendAccountId'), ahasendAccountPlaceholder: t('providerAhasendAccountPlaceholder'),
  tokenKeep: t('providerTokenKeep'), tokenEmpty: t('providerTokenEmpty'),
  apiKeyToken: t('providerApiKeyToken'),
  webhook: t('providerWebhook'), webhookUrl: t('providerWebhookUrl'), copy: t('providerCopy'),
  webhookNote: t('providerWebhookNote'),
  webhookDoc: t('providerWebhookDoc'),
  cfHint: t('providerCfHint'),
  dnsTitle: t('providerDnsTitle'), dnsTip: t('providerDnsTip'),
  spfDesc: t('providerSpfDesc'), spfPlaceholder: t('providerSpfPlaceholder'),
  dmarcDesc: t('providerDmarcDesc'), dmarcPlaceholder: t('providerDmarcPlaceholder'),
  resultPlaceholder: t('providerResultPlaceholder'),
  generate: t('providerGenerate'), copyResult: t('providerCopyResult'),
  dnsFoot: t('providerDnsFoot'), overLimit: t('providerOverLimit'),
  cancel: t('providerCancel'), save: t('providerSave'), saved: t('providerSaved')
}));

const providerList = [
  { key: 'resend', label: 'Resend', mark: 'R' },
  { key: 'plunk', label: 'Plunk', mark: 'P' },
  { key: 'ahasend', label: 'AhaSend', mark: 'A' }
];

const SPF_INCLUDES = ['spf.useplunk.com', 'spf.ahasend.com'];
const domain = ref('');
const aggregationEnabled = ref(0);
const singleName = ref('auto');
const cfg = reactive({});
const usage = reactive({});
const saving = ref(false);
const dnsOpen = ref([]);
const spfInput = ref('');
const spfOutput = ref('');
const spfOverLimit = ref(false);
const dmarcInput = ref('');
const dmarcOutput = ref('');

function bareDomain(d) { return String(d || '').replace(/^@/, ''); }

function initCfg() {
  const providers = parseProviders(props.setting.providers);
  const tokens = props.setting.resendTokens || {};
  const d = bareDomain(domain.value);
  for (const p of providerList) {
    const stored = (providers[d] && providers[d][p.key]) || {};
    const tokenKey = p.key === 'resend' ? d : `${p.key}:${d}`;
    const tokenValue = tokens[tokenKey];
    cfg[p.key] = {
      enabled: stored.enabled === undefined ? 1 : Number(stored.enabled),
      priority: stored.priority === undefined ? providerList.indexOf(p) + 1 : Number(stored.priority),
      dailyCap: stored.dailyCap,
      monthlyCap: stored.monthlyCap,
      accountId: stored.accountId || '',
      token: '',
      configured: !!tokenValue
    };
  }
}

function parseProviders(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw) || {}; } catch { return {}; }
}

function loadUsage() {
  const d = bareDomain(domain.value);
  if (!d) return;
  providerUsage(d).then(res => {
    Object.assign(usage, res || {});
  }).catch(() => {});
}

function usageText(key) {
  const u = usage[key];
  if (!u || !u.configured) return '—';
  const dayCap = cfg[key].dailyCap || u.dailyCap || 0;
  const monthCap = cfg[key].monthlyCap || u.monthlyCap || 0;
  return `${u.dayUsed || 0}/${dayCap || '∞'}  ${u.monthUsed || 0}/${monthCap || '∞'}`;
}

function usageCellText(key, part) {
  const u = usage[key];
  if (!u || !u.configured) return '—';
  const cap = part === 'day'
    ? (cfg[key].dailyCap || u.dailyCap || 0)
    : (cfg[key].monthlyCap || u.monthlyCap || 0);
  const used = part === 'day' ? (u.dayUsed || 0) : (u.monthUsed || 0);
  return `${used}/${cap || '∞'}`;
}

watch(() => props.modelValue, open => {
  if (!open) return;
  domain.value = props.domainList[0] || bareDomain(props.setting.resendTokens && Object.keys(props.setting.resendTokens)[0]) || '';
  aggregationEnabled.value = Number(props.setting.aggregationEnabled || 0);
  singleName.value = (parseProviders(props.setting.providers)._single) || 'auto';
  initCfg();
  loadUsage();
  providerWebhookSecret().then(res => { webhookSecret.value = res?.secret || ''; }).catch(() => { webhookSecret.value = ''; });
  spfInput.value = ''; spfOutput.value = ''; dmarcInput.value = ''; dmarcOutput.value = ''; spfOverLimit.value = false;
});

function onDomainChange() { initCfg(); loadUsage(); }

const webhookSecret = ref('');
function webhookUrl(key) {
  const origin = window.location.origin;
  return `${origin}/api/agg-webhooks/${key}?secret=${encodeURIComponent(webhookSecret.value)}`;
}

function copy(text) {
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => ElMessage({ message: t('providerCopied'), type: 'success', plain: true }));
}

function genSpf() {
  spfOverLimit.value = false;
  const existing = spfInput.value.trim();
  let includes = [];
  if (existing) {
    const found = existing.match(/include:[^\s]+/gi) || [];
    includes = found.map(x => x.slice(8));
  }
  const all = [...new Set([...includes, ...SPF_INCLUDES])];
  // 粗略估算 DNS lookup：每个 include 约 1 次 + a/mx 各算
  const lookups = all.length + 2;
  if (lookups > 10) { spfOverLimit.value = true; spfOutput.value = ''; return; }
  const parts = all.map(x => `include:${x}`);
  const dmarcRelax = existing && /~all/.test(existing) ? '~all' : (existing && /-all/.test(existing) ? '-all' : '~all');
  spfOutput.value = `v=spf1 ${parts.join(' ')} ${dmarcRelax}`;
}

function genDmarc() {
  const existing = dmarcInput.value.trim();
  if (!existing) {
    dmarcOutput.value = 'v=DMARC1; p=none;';
    return;
  }
  const ruaMatch = existing.match(/;\s*rua=[^;]*/i);
  dmarcOutput.value = ruaMatch ? existing.replace(ruaMatch[0], '').replace(/;\s*$/, '') + ';' : existing;
}

function save() {
  if (props.hasCfEmail) return;
  saving.value = true;
  const d = bareDomain(domain.value);
  const providers = parseProviders(props.setting.providers);
  if (!providers[d]) providers[d] = {};
  const resendTokens = {};

  for (const p of providerList) {
    const c = cfg[p.key];
    providers[d][p.key] = {
      enabled: c.enabled,
      priority: c.priority,
      dailyCap: c.dailyCap,
      monthlyCap: c.monthlyCap,
      ...(p.key === 'ahasend' ? { accountId: (c.accountId || '').trim() } : {})
    };
    const tokenKey = p.key === 'resend' ? d : `${p.key}:${d}`;
    if (c.token && c.token.trim()) {
      resendTokens[tokenKey] = c.token.trim();
    }
    // 留空 = 不修改，绝不写回脱敏串
  }
  providers._single = singleName.value;

  const payload = {
    aggregationEnabled: aggregationEnabled.value,
    providers: JSON.stringify(providers),
    resendTokens
  };
  Promise.resolve(props.onSave(payload)).then(() => {
    saving.value = false;
    visible.value = false;
    ElMessage({ message: txt.value.saved, type: 'success', plain: true });
  }).catch(() => { saving.value = false; });
}

function onClosed() { saving.value = false; }
</script>

<style scoped>
.provider-dialog :deep(.el-dialog__body) { padding-top: 8px; max-height: calc(85vh - 120px); overflow-y: auto; }
.pd-block { margin-bottom: 8px; }
.pd-disabled { opacity: 0.55; pointer-events: none; }
.pd-row { display: flex; align-items: center; margin-bottom: 12px; gap: 12px; }
.pd-row-top { border-bottom: 1px solid var(--el-border-color-light); padding-bottom: 12px; }
.pd-label { width: 130px; flex-shrink: 0; font-size: 14px; }
.pd-control { flex: 1; }
.pd-q { margin-left: 3px; color: var(--el-text-color-secondary); cursor: pointer; vertical-align: middle; }
.pd-cards { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.pd-card { border: 1px solid var(--el-border-color-light); border-radius: 6px; padding: 10px 12px; }
.pd-card-main { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 10px; align-items: start; }
.pd-card-side { display: flex; flex-direction: column; gap: 8px; }
.pd-card-title { display: flex; align-items: center; gap: 6px; }
.pd-mark { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 4px; font-size: 12px; color: #fff; flex-shrink: 0; }
.pd-mark-resend { background: #6366f1; }
.pd-mark-plunk { background: #f59e0b; }
.pd-mark-ahasend { background: #10b981; }
.pd-name { font-size: 14px; font-weight: 600; }
.pd-card-meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--el-text-color-secondary); }
.pd-card-fields { display: flex; flex-direction: column; min-width: 0; }
.pd-field-label { font-size: 12px; color: var(--el-text-color-secondary); margin-bottom: 3px; }
.pd-field-label-gap { margin-top: 10px; }
.pd-field-gap { margin-bottom: 8px; }
.pd-token-gap { margin-top: 2px; }
.pd-webhook-inline { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.pd-card-foot { display: grid; grid-template-columns: 120px minmax(0,1fr); gap: 10px; align-items: center; margin-top: 5px; }
.pd-card-foot .pd-webhook-inline { margin-top: 0; }
.pd-card-foot .pd-field-label { margin-bottom: 0; }
.pd-fields-ahasend .pd-field-gap, .pd-fields-ahasend .pd-token-gap { transform: translateY(6px); }
.pd-webhook-input { flex: 1; min-width: 0; }
.pd-usage { display: inline-flex; align-items: flex-end; gap: 10px; }
.pd-usage-cell { display: inline-flex; flex-direction: column; align-items: center; line-height: 1.25; }
.pd-usage-label { font-size: 11px; font-style: normal; color: var(--el-text-color-placeholder); }
.pd-usage-num { font-size: 12px; color: var(--el-text-color-secondary); white-space: nowrap; }
.pd-webhook-note { margin-top: 6px; margin-bottom: 0; }
.pd-webhook-doc { margin-top: 4px; margin-bottom: 14px; }
.pd-webhook-doc a { color: var(--el-color-primary); text-decoration: underline; }
.pd-copy-line { display: flex; gap: 8px; }
.pd-note { font-size: 12px; color: var(--el-text-color-secondary); line-height: 1.6; margin-top: 6px; }
.pd-dns { margin-top: 4px; }
.pd-dns-title-wrap { display: inline-flex; align-items: center; flex-wrap: wrap; }
.pd-dns-doc { margin-left: 0; color: var(--el-color-primary); text-decoration: underline; font-size: 12px; font-weight: 400; }
@media (max-width: 767px) {
  .pd-dns :deep(.el-collapse-item__header) { height: auto; min-height: 48px; padding: 8px 0; line-height: 1.4; }
  .pd-dns-title-wrap { flex-direction: column; align-items: flex-start; gap: 2px; }
  .pd-dns-doc { margin-left: 0; }
}
.pd-dns-tip { margin-bottom: 10px; }
.pd-dns-block { border: 1px solid var(--el-border-color-light); border-radius: 4px; padding: 10px; margin-bottom: 10px; }
.pd-dns-label { font-weight: 600; font-size: 14px; margin-bottom: 4px; }
.pd-dns-actions { margin: 8px 0; }
.pd-dns-foot { margin-top: 4px; }
.pd-error { color: var(--el-color-danger); font-size: 12px; margin-top: 6px; }
.cf-hint { margin-bottom: 12px; }
</style>

<style>
.provider-dialog.el-dialog { max-width: 94vw; }
</style>
