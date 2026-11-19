import { Form, Head } from '@inertiajs/react';
import { CircleAlert } from 'lucide-react';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import { store } from '@/routes/login';

type Props = {
    status?: string;
};

export default function Login({ status }: Props) {
    return (
        <>
            <Head title="Log in" />

            {status && (
                <div className="nb-alert nb-alert--info mb-4" role="status">
                    <div className="nb-alert__content">
                        <p className="nb-alert__body">{status}</p>
                    </div>
                </div>
            )}

            <PasskeyVerify />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        {(errors.email || errors.password) && (
                            <div
                                className="nb-alert nb-alert--error"
                                role="alert"
                            >
                                <CircleAlert
                                    className="nb-alert__icon"
                                    aria-hidden="true"
                                />
                                <div className="nb-alert__content">
                                    <p className="nb-alert__body">
                                        {errors.email ?? errors.password}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="nb-field">
                            <label htmlFor="email" className="nb-field__label">
                                Email address
                            </label>
                            <input
                                id="email"
                                type="email"
                                name="email"
                                className="nb-input"
                                required
                                autoFocus
                                autoComplete="username"
                                placeholder="you@example.com"
                                aria-invalid={errors.email ? true : undefined}
                            />
                        </div>

                        <div className="nb-field">
                            <label
                                htmlFor="password"
                                className="nb-field__label"
                            >
                                Password
                            </label>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder="Password"
                            />
                        </div>

                        <label className="nb-check">
                            <input
                                type="checkbox"
                                id="remember"
                                name="remember"
                                value="1"
                                className="nb-checkbox"
                            />
                            Keep me signed in on this device
                        </label>

                        <button
                            type="submit"
                            className="nb-btn nb-btn--primary nb-btn--lg nb-btn--block"
                            aria-busy={processing || undefined}
                            disabled={processing}
                            data-test="login-button"
                        >
                            Log in
                        </button>

                        <p className="nb-meta text-center">
                            Private library — accounts are created by the owner
                            with{' '}
                            <code className="nb-mono">
                                php artisan stash:create-owner
                            </code>
                            .
                        </p>
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Log in',
    description: 'Welcome back to your stash.',
};
