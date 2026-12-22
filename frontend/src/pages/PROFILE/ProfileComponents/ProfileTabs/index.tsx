import { motion, AnimatePresence } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Bookmark, PenSquare } from 'lucide-react';
import type { IBlog, IUser } from '@/types';
import ProfileBlogCard from '../ProfileBlogCard';

interface ProfileTabsProps {
    activeTab: string;
    onTabChange: (tab: string) => void;
    displayBlogs: IBlog[];
    savedBlogs: IBlog[];
    savedBlogIdSet: Set<string>;
    user: IUser;
    isCurrentUser: boolean;
}

export const ProfileTabs = ({
    activeTab,
    onTabChange,
    displayBlogs,
    savedBlogs,
    savedBlogIdSet,
    user,
    isCurrentUser,
}: ProfileTabsProps) => (
    <Tabs
        value={activeTab}
        onValueChange={onTabChange}
        className="w-full"
    >
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
        >
            <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto bg-gray-100 p-1 h-auto rounded-xl mb-8">
                {[
                    { value: 'blogs', label: 'Blogs' },
                    { value: 'saved', label: 'Saved' },
                    { value: 'about', label: 'About' },
                ].map(tab => (
                    <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="py-3 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-indigo-600 font-medium transition-all duration-200"
                    >
                        {tab.label}
                    </TabsTrigger>
                ))}
            </TabsList>
        </motion.div>

        <AnimatePresence mode="wait">
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
            >
                <TabsContent value="blogs" className="space-y-6">
                    {displayBlogs.length ? (
                        displayBlogs.map((blog, i) => (
                            <motion.div
                                key={blog._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.4,
                                    delay: i * 0.1,
                                }}
                            >
                                <ProfileBlogCard
                                    blog={blog}
                                    isSaved={savedBlogIdSet.has(blog._id)}
                                    userId={user._id}
                                />
                            </motion.div>
                        ))
                    ) : (
                        <Card className="text-center py-16 border-2 border-dashed border-gray-200">
                            <div className="mx-auto max-w-md">
                                <PenSquare className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                                <h3 className="text-xl font-semibold text-gray-700 mb-3">
                                    {isCurrentUser
                                        ? "You haven't written any blogs yet"
                                        : 'No Blogs Yet'}
                                </h3>
                                <p className="text-sm text-gray-500">
                                    Start creating amazing content today!
                                </p>
                            </div>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="saved" className="space-y-6">
                    {isCurrentUser && savedBlogs.length ? (
                        savedBlogs.map((blog, i) => (
                            <motion.div
                                key={blog._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.4,
                                    delay: i * 0.1,
                                }}
                            >
                                <ProfileBlogCard
                                    blog={blog}
                                    isSaved={true}
                                    userId={user._id}
                                />
                            </motion.div>
                        ))
                    ) : (
                        <Card className="text-center py-16 border-2 border-dashed border-gray-200">
                            <div className="mx-auto max-w-md">
                                <Bookmark className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                                <h3 className="text-xl font-semibold text-gray-700 mb-3">
                                    No Saved Blogs Yet
                                </h3>
                                <p className="text-sm text-gray-500">
                                    Save blogs to access them here anytime.
                                </p>
                            </div>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="about" className="space-y-6">
                    <Card className="p-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-3">
                            About {user.username}
                        </h3>

                        <p className="text-gray-700">
                            Joined{' '}
                            {user.createdAt
                                ? new Date(user.createdAt).toLocaleDateString(
                                    'en-US',
                                    {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric',
                                    }
                                )
                                : 'No bio available.'}
                        </p>
                    </Card>
                </TabsContent>
            </motion.div>
        </AnimatePresence>
    </Tabs>
);

export default ProfileTabs;
