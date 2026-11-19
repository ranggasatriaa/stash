import { Form, Head, usePage } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';

export default function Profile() {
    const user = usePage().props.auth.user;

    return (
        <>
            <Head title="Profile settings" />
            <div className="nb-panel p-5 sm:p-6">
                <h2 className="nb-h3 mb-1">Profile</h2>
                <p className="mb-5 text-sm text-muted-text">
                    Your name and the e-mail you sign in with.
                </p>
                <Form
                    {...ProfileController.update.form()}
                    options={{ preserveScroll: true }}
                    className="flex flex-col gap-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="nb-field">
                                <label
                                    htmlFor="name"
                                    className="nb-field__label"
                                >
                                    Name
                                </label>
                                <input
                                    id="name"
                                    name="name"
                                    className="nb-input"
                                    defaultValue={user.name}
                                    required
                                    autoComplete="name"
                                    aria-invalid={
                                        errors.name ? true : undefined
                                    }
                                />
                                {errors.name && (
                                    <p className="nb-field__error">
                                        {errors.name}
                                    </p>
                                )}
                            </div>
                            <div className="nb-field">
                                <label
                                    htmlFor="email"
                                    className="nb-field__label"
                                >
                                    Email address
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    className="nb-input"
                                    defaultValue={user.email}
                                    required
                                    autoComplete="username"
                                    aria-invalid={
                                        errors.email ? true : undefined
                                    }
                                />
                                {errors.email && (
                                    <p className="nb-field__error">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                            <div>
                                <button
                                    type="submit"
                                    className="nb-btn nb-btn--primary"
                                    disabled={processing}
                                    aria-busy={processing || undefined}
                                    data-test="update-profile-button"
                                >
                                    Save profile
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
