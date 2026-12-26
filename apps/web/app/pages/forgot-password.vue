<script setup lang="ts">
import { useDootText } from '@doot-games/ui/locale'

/** Traducción de la interfaz. @author Sergio Vargas */
const dootText = useDootText()

/** Ask for a password-reset email. The reply is the same whether or not the
 *  address has an account, so this page can't be used to discover accounts. */
import { ref } from 'vue'

useHead({ title: 'Reset your password · Doot' })

const route = useRoute()
const email = ref(typeof route.query.email === 'string' ? route.query.email : '')
const busy = ref(false)
const sent = ref(false)
const error = ref('')

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  const res = await authClient.requestPasswordReset({ email: email.value.trim() })
  busy.value = false
  if (res.error) {
    // Only real failures land here (rate limit, network); "no such account" does not.
    error.value =
      res.error.status === 429
        ? 'Too many tries. Wait a minute, then try again.'
        : (res.error.message ?? 'Something went wrong. Try again in a moment.')
    return
  }
  sent.value = true
}
</script>

<template>
  <AuthCard kicker="Locked out?" :title="dootText('Reset your password')">
    <template v-if="!sent">
      <p class="auth-note">{{ dootText('Enter the email you signed up with. We\'ll send a link to choose a new password.') }}</p>
      <form class="auth-form" @submit.prevent="submit">
        <label class="sf-field">
          <span class="sf-label">{{ dootText('Email') }}</span>
          <input v-model="email" class="sf-input" type="email" autocomplete="username" required :placeholder="dootText('you@example.com')" />
        </label>
        <button class="btn btn-primary btn-lg btn-block" type="submit" :disabled="busy">
          {{ busy ? dootText('Sending…') : dootText('Send reset link') }}
        </button>
        <p v-if="error" class="sf-error" role="alert">{{ dootText(error) }}</p>
      </form>
    </template>
    <div v-else role="status">
      <p class="auth-done">
        {{ dootText('If') }} <strong>{{ email.trim() }}</strong> {{ dootText('has a Doot account, a reset link is on its way. It works once, for 1 hour.') }}
      </p>
      <p class="auth-note">{{ dootText('Nothing after a few minutes? Check your spam folder, or make sure that\'s the address you signed up with.') }}</p>
    </div>
    <p class="auth-toggle">
      {{ dootText('Remembered it?') }}
      <NuxtLink class="linkbtn" to="/login">{{ dootText('Back to sign in') }}</NuxtLink>
    </p>
  </AuthCard>
</template>
