import React, { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, View, Text, TextInput, ScrollView, TouchableOpacity, StatusBar, StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, Image, Share, Animated, BackHandler, Modal, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import { supabase, isSupabaseConfigured } from './src/lib/supabase';

function FlyingReactions({emoji,onDone}){
 const values=React.useMemo(()=>Array.from({length:10},()=>new Animated.Value(0)),[]);

 useEffect(()=>{Animated.parallel(values.map((v,i)=>Animated.timing(v,{toValue:1,duration:900,delay:i*35,useNativeDriver:true}))).start(({finished})=>{if(finished)onDone?.();});return()=>values.forEach(v=>v.stopAnimation());},[]);
 return <View pointerEvents="none" style={{position:'absolute',left:0,right:0,bottom:44,height:150,zIndex:30,elevation:10}}>{values.map((v,i)=><Animated.Text key={i} style={{position:'absolute',left:'44%',bottom:0,fontSize:22,opacity:v.interpolate({inputRange:[0,0.15,0.8,1],outputRange:[0,1,1,0]}),transform:[{translateX:v.interpolate({inputRange:[0,1],outputRange:[0,((i%5)-2)*24]})},{translateY:v.interpolate({inputRange:[0,1],outputRange:[0,-100-(i%4)*18]})},{scale:v.interpolate({inputRange:[0,0.2,1],outputRange:[0.35,1.2,0.65]})}]}}>{emoji}</Animated.Text>)}</View>;
}
function WelcomeGreeting({name,onClose}){
 const progress=React.useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.timing(progress,{toValue:1,duration:720,useNativeDriver:false}));loop.start();const timer=setTimeout(onClose,3200);return()=>{loop.stop();clearTimeout(timer);};},[]);
 const color=progress.interpolate({inputRange:[0,.2,.4,.6,.8,1],outputRange:['#F44336','#FF9800','#FFEB3B','#4CAF50','#2196F3','#9C27B0']});
 return <View pointerEvents="none" style={{position:'absolute',left:12,right:12,bottom:48,zIndex:50,elevation:20,alignItems:'center'}}><View style={{backgroundColor:'#102A43',paddingHorizontal:18,paddingVertical:12,borderRadius:22,borderWidth:1,borderColor:'#D8B65A'}}><Animated.Text style={{color,fontSize:17,fontWeight:'900',textAlign:'center'}}>😊 اتفضل حبابك عشرة يا {name}</Animated.Text></View></View>;
}
function VideoMedia({item,onOpen,fullScreen=false}){const player=useVideoPlayer(item.url,p=>{p.loop=false;});return <View style={{marginTop:fullScreen?0:10}}><VideoView player={player} style={{width:'100%',height:fullScreen?610:250,backgroundColor:'#050505',borderRadius:fullScreen?0:12}} contentFit={fullScreen?'contain':'cover'} allowsFullscreen nativeControls/>{onOpen?<TouchableOpacity activeOpacity={0.85} onPress={onOpen} style={{alignSelf:'flex-end',marginTop:7,backgroundColor:'#E8F0FF',borderColor:'#B8CCF0',borderWidth:1,borderRadius:18,paddingHorizontal:13,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:6}}><Ionicons name="play-circle" size={17} color={BLUE}/><Text style={{color:BLUE,fontWeight:'900',fontSize:12}}>فتح قائمة الريلز</Text></TouchableOpacity>:null}</View>;}
function MediaItem({item,onOpen,fullScreen=false}){if(item.media_type==='image')return <Image source={{uri:item.url}} style={{width:'100%',height:fullScreen?460:250,borderRadius:fullScreen?0:8,marginTop:fullScreen?0:10}} resizeMode={fullScreen?'contain':'cover'}/>;return <VideoMedia item={item} onOpen={onOpen} fullScreen={fullScreen}/>;}
const BLUE='#0752E8', DARK='#071A4C', BG='#F5F7FC', WHITE='#FFFFFF', MUTED='#66738F', LINE='#DCE4F3', GREEN='#C08A16';
function AppContent(){
 const [session,setSession]=useState(null),[boot,setBoot]=useState(true),[showIntro,setShowIntro]=useState(true),[globeSpin]=useState(new Animated.Value(0)),[introOpacity]=useState(new Animated.Value(0)),[introScale]=useState(new Animated.Value(0.82)),[mode,setMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[verificationCode,setVerificationCode]=useState(''),[fullName,setFullName]=useState(''),[username,setUsername]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [tab,setTab]=useState('الرئيسية'),[profileSection,setProfileSection]=useState('منشورات'),[tabHistory,setTabHistory]=useState([]),[selectedVideoPostId,setSelectedVideoPostId]=useState(null),[posts,setPosts]=useState([]),[reports,setReports]=useState([]),[feedbackItems,setFeedbackItems]=useState([]),[pageMembership,setPageMembership]=useState([]),[groupMembership,setGroupMembership]=useState([]),[stories,setStories]=useState([]),[activeStory,setActiveStory]=useState(null),[storyBusy,setStoryBusy]=useState(false),[draft,setDraft]=useState(''),[selectedMedia,setSelectedMedia]=useState([]),[uploading,setUploading]=useState(false),[profile,setProfile]=useState(null),[profileEditing,setProfileEditing]=useState(false),[editName,setEditName]=useState(''),[editBio,setEditBio]=useState(''),[commentFor,setCommentFor]=useState(null),[commentText,setCommentText]=useState(''),[commentLoading,setCommentLoading]=useState(false),[commentBusy,setCommentBusy]=useState(false),[comments,setComments]=useState({}),[liked,setLiked]=useState([]),[following,setFollowing]=useState([]),[savedPosts,setSavedPosts]=useState([]),[hiddenPosts,setHiddenPosts]=useState([]),[requests,setRequests]=useState([]),[people,setPeople]=useState([]),[feedbackKind,setFeedbackKind]=useState('suggestion'),[feedbackSubject,setFeedbackSubject]=useState(''),[feedbackMessage,setFeedbackMessage]=useState(''),[conversations,setConversations]=useState([]),[activeConversation,setActiveConversation]=useState(null),[messages,setMessages]=useState([]),[messageDraft,setMessageDraft]=useState(''),[notifications,setNotifications]=useState([]),[searchTerm,setSearchTerm]=useState(''),[searchResults,setSearchResults]=useState({users:[],posts:[]}),[searching,setSearching]=useState(false),[pages,setPages]=useState([]),[groups,setGroups]=useState([]),[directoryName,setDirectoryName]=useState(''),[directoryDescription,setDirectoryDescription]=useState(''),[directoryPurpose,setDirectoryPurpose]=useState(''),[directoryVisibility,setDirectoryVisibility]=useState('public'),[directoryBusy,setDirectoryBusy]=useState(false),[reactionByPost,setReactionByPost]=useState({}),[reactionPicker,setReactionPicker]=useState(null),[reactionBurst,setReactionBurst]=useState(null),[welcomeFor,setWelcomeFor]=useState(null),[drawerOpen,setDrawerOpen]=useState(false),[isAdmin,setIsAdmin]=useState(false),[adminBusy,setAdminBusy]=useState(false),[sharedPostId,setSharedPostId]=useState(null),[verificationRequests,setVerificationRequests]=useState([]),[verifyName,setVerifyName]=useState(''),[verifyEmail,setVerifyEmail]=useState(''),[verifyReason,setVerifyReason]=useState(''),[verifyReceipt,setVerifyReceipt]=useState(null),[verifyBusy,setVerifyBusy]=useState(false),[verifyReference,setVerifyReference]=useState('');
 function navigateTo(nextTab){
  if(nextTab===tab)return;
  setTabHistory(history=>[...history,tab]);
  setTab(nextTab);
 }
 useEffect(()=>{
  const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{
   if(commentFor){setCommentFor(null);setCommentText('');return true;}
   if(activeConversation){setActiveConversation(null);setMessages([]);return true;}
   if(tabHistory.length){
    const previous=tabHistory[tabHistory.length-1];
    setTabHistory(history=>history.slice(0,-1));
    setTab(previous);
    return true;
   }
   if(tab!=='الرئيسية'){setTab('الرئيسية');return true;}
   return true;
  });
  return ()=>subscription.remove();
 },[commentFor,activeConversation,tabHistory,tab]);
 useEffect(()=>{Animated.parallel([Animated.timing(globeSpin,{toValue:1,duration:2400,useNativeDriver:true}),Animated.sequence([Animated.delay(350),Animated.parallel([Animated.timing(introOpacity,{toValue:1,duration:900,useNativeDriver:true}),Animated.spring(introScale,{toValue:1,friction:6,tension:45,useNativeDriver:true})])])]).start(()=>setShowIntro(false));return()=>{globeSpin.stopAnimation();introOpacity.stopAnimation();introScale.stopAnimation();};},[]);
 useEffect(()=>{if(!supabase){setBoot(false);return;}supabase.auth.getSession().then(({data})=>{setSession(data.session);setBoot(false);}).catch(()=>setBoot(false));const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));return()=>subscription.unsubscribe();},[]);
 useEffect(()=>{if(session)loadData();},[session]);
 useEffect(()=>{const openShared=url=>{if(!url)return;const m=url.match(/sanasudan:\/\/post\/([^/?#]+)/i);if(m){setSharedPostId(decodeURIComponent(m[1]));setTab('الرئيسية');}};Linking.getInitialURL().then(openShared).catch(()=>{});const sub=Linking.addEventListener('url',e=>openShared(e.url));return()=>sub.remove();},[]);
 useEffect(()=>{
  if(!session||!supabase)return;
  const channel=supabase.channel('sana-post-reactions-'+session.user.id).on('postgres_changes',{event:'*',schema:'public',table:'post_reactions'},async payload=>{
   const row=payload.new||payload.old;if(!row?.post_id)return;
   const [reactionRows,likeRows]=await Promise.all([
    supabase.from('post_reactions').select('reaction_type,user_id').eq('post_id',row.post_id),
    supabase.from('likes').select('user_id').eq('post_id',row.post_id)
   ]);
   if(reactionRows.error)console.warn('SANA realtime reactions:',reactionRows.error.message);
   if(likeRows.error)console.warn('SANA realtime likes:',likeRows.error.message);
   const counts={};
   for(const r of reactionRows.data||[])counts[r.reaction_type]=(counts[r.reaction_type]||0)+1;
   counts.like=(likeRows.data||[]).length;
   setPosts(current=>current.map(p=>p.id===row.post_id?{...p,reactions:counts,likes:counts.like||0}:p));
   if(payload.eventType!=='DELETE'&&row.user_id!==session.user.id){
    const emoji=REACTION_OPTIONS.find(x=>x.key===row.reaction_type)?.emoji||'👍';
    setReactionBurst({postId:row.post_id,emoji,nonce:Date.now()});
   }
  }).subscribe();
  return()=>{supabase.removeChannel(channel);};
 },[session]);

 async function loadData(){
  if(!supabase||!session?.user)return;
  const uid=session.user.id;
  const adminCheck=await supabase.rpc('is_sana_admin');
  const isAdminNow=!adminCheck.error && adminCheck.data===true;
  setIsAdmin(isAdminNow);
  if(adminCheck.error)console.warn('SANA admin permission check:',adminCheck.error.message);
  const [pr,po,li,fr,pe,fo,sv,cm,nr,pg,gr,st,rp,fb]=await Promise.all([
   supabase.from('profiles').select('*').eq('id',uid).maybeSingle(),
   // Fetch posts without embedded relationships so a missing/ambiguous join
   // cannot silently make the entire home feed disappear.
   supabase.from('posts').select('id,user_id,body,created_at').order('created_at',{ascending:false}).limit(50),
   supabase.from('likes').select('post_id').eq('user_id',uid),
   supabase.from('friend_requests').select('*').eq('receiver_id',uid).eq('status','pending'),
   supabase.from('profiles').select('id,display_name,username,avatar_url,verified_until').neq('id',uid).order('created_at',{ascending:false}).limit(30),
   supabase.from('followers').select('followed_id').eq('follower_id',uid),
   supabase.from('saved_posts').select('post_id').eq('user_id',uid),
   supabase.from('conversation_members').select('conversation_id,last_read_at').eq('user_id',uid),
   supabase.from('notifications').select('id,kind,body,is_read,created_at,actor_id').eq('recipient_id',uid).order('created_at',{ascending:false}).limit(50),
   supabase.from('pages').select('id,title,description,owner_id,created_at,is_public').order('created_at',{ascending:false}).limit(50),
   supabase.from('groups').select('id,name,description,owner_id,created_at,is_public').order('created_at',{ascending:false}).limit(50),
   supabase.from('stories').select('id,user_id,storage_path,media_type,caption,created_at,expires_at').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(100),
   isAdminNow?supabase.from('reports').select('id,reporter_id,target_type,target_id,reason,details,status,created_at').order('created_at',{ascending:false}).limit(100):Promise.resolve({data:[],error:null}),
   isAdminNow?supabase.from('user_feedback').select('id,user_id,kind,subject,message,status,admin_reply,created_at').order('created_at',{ascending:false}).limit(100):Promise.resolve({data:[],error:null})
  ]);
  if(pr.error)console.warn('SANA profile load:',pr.error.message);else if(pr.data){setProfile(pr.data);setEditName(pr.data.display_name||'');setEditBio(pr.data.bio||'');}
  if(po.error){
   console.error('SANA feed load:',po.error.message);
   Alert.alert('تعذر تحميل المنشورات',po.error.message+' — تحقق من اتصال قاعدة البيانات وسياسات قراءة المنشورات.');
   setPosts([]);
  }else{
   const rows=po.data||[],ids=rows.map(p=>p.id),userIds=[...new Set(rows.map(p=>p.user_id))];
   const [profilesResult,likesResult,commentsResult,mediaResult,reactionsResult]=await Promise.all([
    userIds.length?supabase.from('profiles').select('id,display_name,username,avatar_url,verified_until').in('id',userIds):Promise.resolve({data:[],error:null}),
    ids.length?supabase.from('likes').select('post_id').in('post_id',ids):Promise.resolve({data:[],error:null}),
    ids.length?supabase.from('comments').select('post_id').in('post_id',ids):Promise.resolve({data:[],error:null}),
    ids.length?supabase.from('post_media').select('id,post_id,storage_path,media_type,mime_type,position').in('post_id',ids).order('position') :Promise.resolve({data:[],error:null}),
    ids.length?supabase.from('post_reactions').select('post_id,user_id,reaction_type').in('post_id',ids):Promise.resolve({data:[],error:null})
   ]);
   for(const [label,result] of [['profiles',profilesResult],['likes',likesResult],['comments',commentsResult],['media',mediaResult],['reactions',reactionsResult]])if(result.error)console.warn('SANA '+label+' load:',result.error.message);
   const profileById=Object.fromEntries((profilesResult.data||[]).map(p=>[p.id,p]));
   const likeCounts={},commentCounts={},mediaByPost={},reactionCounts={},mine={};
   for(const row of likesResult.data||[])likeCounts[row.post_id]=(likeCounts[row.post_id]||0)+1;
   for(const row of commentsResult.data||[])commentCounts[row.post_id]=(commentCounts[row.post_id]||0)+1;
   for(const row of reactionsResult.data||[]){
    reactionCounts[row.post_id]||={};
    reactionCounts[row.post_id][row.reaction_type]=(reactionCounts[row.post_id][row.reaction_type]||0)+1;
    if(row.user_id===uid)mine[row.post_id]=row.reaction_type;
   }

   await Promise.all((mediaResult.data||[]).map(async media=>{
    const signed=await supabase.storage.from('arhkaka-media').createSignedUrl(media.storage_path,259200);
    if(signed.data?.signedUrl)(mediaByPost[media.post_id]||=[]).push({...media,url:signed.data.signedUrl});
    else if(signed.error)console.warn('SANA media URL error:',signed.error.message,media.storage_path);
   }));
   setReactionByPost(mine);
   setLiked(Object.keys(mine).filter(postId=>mine[postId]==='like'));
   setPosts(rows.map(p=>{
    const author=profileById[p.user_id],counts={...(reactionCounts[p.id]||{})};
    return {id:p.id,user_id:p.user_id,name:author?.display_name||'عضو سَنا سودان',avatar_url:author?.avatar_url||null,handle:author?.username?'@'+author.username:'',verified_until:author?.verified_until||null,body:p.body,media:mediaByPost[p.id]||[],likes:counts.like||0,comments:commentCounts[p.id]||0,reactions:counts,time:new Date(p.created_at).toLocaleDateString('ar')};
   }));
  }
  if(li.error)console.warn('SANA legacy likes query:',li.error.message);
  if(fr.error)console.warn('SANA friend requests:',fr.error.message);else if(fr.data)setRequests(fr.data);
  if(pe.error)console.warn('SANA people:',pe.error.message);else if(pe.data)setPeople(pe.data);
  if(fo.error)console.warn('SANA follows:',fo.error.message);else if(fo.data)setFollowing(fo.data.map(x=>x.followed_id));
  if(sv.error)console.warn('SANA saved posts:',sv.error.message);else if(sv.data)setSavedPosts(sv.data.map(x=>x.post_id));
  if(nr.error)console.warn('SANA notifications:',nr.error.message);else if(nr.data)setNotifications(nr.data);
  if(pg.error)console.warn('SANA pages:',pg.error.message);else if(pg.data){setPages(pg.data);const memberships=await supabase.from('page_members').select('page_id').eq('user_id',uid);if(memberships.error)console.warn('SANA page memberships:',memberships.error.message);else setPageMembership((memberships.data||[]).map(x=>x.page_id));}
  if(gr.error)console.warn('SANA groups:',gr.error.message);else if(gr.data){setGroups(gr.data);const memberships=await supabase.from('group_members').select('group_id').eq('user_id',uid);if(memberships.error)console.warn('SANA group memberships:',memberships.error.message);else setGroupMembership((memberships.data||[]).map(x=>x.group_id));}
  if(rp.error){console.warn('SANA reports:',rp.error.message);setReports([]);}else setReports(rp.data||[]);
  if(fb.error){console.warn('SANA feedback:',fb.error.message);setFeedbackItems([]);}else setFeedbackItems(fb.data||[]);
  const vr=await supabase.from('verification_requests').select('*').order('created_at',{ascending:false}).limit(isAdminNow?100:10);
  if(vr.error){console.warn('SANA verification requests:',vr.error.message);setVerificationRequests([]);}else{
   let verifiedRows=vr.data||[];
   if(isAdminNow){verifiedRows=await Promise.all(verifiedRows.map(async item=>{if(!item.receipt_path)return item;const signed=await supabase.storage.from('sana-verification-receipts').createSignedUrl(item.receipt_path,300);return {...item,receipt_url:signed.data?.signedUrl||null};}));}
   setVerificationRequests(verifiedRows);
  }
  if(st.error){console.warn('SANA stories:',st.error.message);}else{
   const storyRows=st.data||[],storyUserIds=[...new Set(storyRows.map(x=>x.user_id))];
   const storyProfiles=storyUserIds.length?await supabase.from('profiles').select('id,display_name,avatar_url').in('id',storyUserIds):{data:[],error:null};
   if(storyProfiles.error)console.warn('SANA story profiles:',storyProfiles.error.message);
   const storyProfileMap=Object.fromEntries((storyProfiles.data||[]).map(x=>[x.id,x]));
   const readyStories=await Promise.all(storyRows.map(async story=>{
    const signed=await supabase.storage.from('arhkaka-media').createSignedUrl(story.storage_path,3600);
    if(!signed.data?.signedUrl){if(signed.error)console.warn('SANA story media:',signed.error.message);return null;}
    const author=storyProfileMap[story.user_id];
    return {...story,url:signed.data.signedUrl,name:author?.display_name||'عضو سَنا سودان',avatar_url:author?.avatar_url||null};
   }));
   setStories(current=>{
    const keep=new Map(current.filter(item=>!item.expires_at||new Date(item.expires_at)>new Date()).map(item=>[item.id,item]));
    for(const item of readyStories.filter(Boolean))keep.set(item.id,item);
    return [...keep.values()].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
   });
  }
  if(cm.error)console.warn('SANA conversation memberships:',cm.error.message);
  if(cm.data?.length){
   const ids=cm.data.map(x=>x.conversation_id);
   const cr=await supabase.from('conversations').select('id,title,kind,last_message_at').in('id',ids).order('last_message_at',{ascending:false});
   if(cr.error)console.warn('SANA conversations:',cr.error.message);
   if(cr.data){const rows=[];for(const conv of cr.data){const mr=await supabase.from('conversation_members').select('user_id,profiles(display_name,username)').eq('conversation_id',conv.id).neq('user_id',uid);rows.push({...conv,other:mr.data?.[0]||null});}setConversations(rows);}
  }else setConversations([]);
 }
 async function toggleDirectoryMembership(kind,itemId){
  const table=kind==='pages'?'page_members':'group_members';const column=kind==='pages'?'page_id':'group_id';const current=kind==='pages'?pageMembership:groupMembership;const joined=current.includes(itemId);
  const result=joined?await supabase.from(table).delete().eq(column,itemId).eq('user_id',session.user.id):await supabase.from(table).insert({[column]:itemId,user_id:session.user.id});
  if(result.error){Alert.alert(joined?'تعذر إلغاء الانضمام':'تعذر الانضمام',result.error.message);return;}
  const setter=kind==='pages'?setPageMembership:setGroupMembership;setter(items=>joined?items.filter(x=>x!==itemId):[...items,itemId]);
 }
 async function createDirectoryItem(kind){
  if(!directoryName.trim()){Alert.alert('الاسم مطلوب','اكتب اسماً واضحاً أولاً.');return;}
  setDirectoryBusy(true);
  const payload=kind==='pages'?{owner_id:session.user.id,title:directoryName.trim(),description:(directoryPurpose?'الغرض: '+directoryPurpose+'\n':'')+directoryDescription.trim(),is_public:directoryVisibility==='public'}:{owner_id:session.user.id,name:directoryName.trim(),description:(directoryPurpose?'الغرض: '+directoryPurpose+'\n':'')+directoryDescription.trim(),is_public:directoryVisibility==='public'};
  const {data,error}=await supabase.from(kind).insert(payload).select().single();
  setDirectoryBusy(false);
  if(error){Alert.alert('تعذر الإنشاء',error.message+' — قد تحتاج لتطبيق تحديث قاعدة البيانات.');return;}
  if(kind==='pages'){setPages(current=>[data,...current]);setPageMembership(current=>current.includes(data.id)?current:[...current,data.id]);}else{setGroups(current=>[data,...current]);setGroupMembership(current=>current.includes(data.id)?current:[...current,data.id]);}
  setDirectoryName('');setDirectoryDescription('');setDirectoryPurpose('');setDirectoryVisibility('public');Alert.alert('تم الإنشاء',kind==='pages'?'تم إنشاء الصفحة.':'تم إنشاء المجموعة.');
 }
 useEffect(()=>{
  if(!session||!supabase)return;
  const channel=supabase.channel('sana-live-'+session.user.id+'-'+(activeConversation?.id||'inbox'))
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'recipient_id=eq.'+session.user.id},payload=>{const row=payload.new;if(row?.id)setNotifications(current=>[row,...current.filter(x=>x.id!==row.id)].slice(0,100));});
  if(activeConversation?.id)channel.on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+activeConversation.id},payload=>{const row=payload.new;if(row?.id&&row.sender_id!==session.user.id)setMessages(current=>current.some(x=>x.id===row.id)?current:[...current,row]);});
  channel.subscribe();return()=>{supabase.removeChannel(channel);};
 },[session,activeConversation?.id]);

 async function openConversation(conv){
  setActiveConversation(conv);navigateTo('الرسائل');
  const {data,error}=await supabase.from('messages').select('id,sender_id,body,created_at').eq('conversation_id',conv.id).is('deleted_at',null).order('created_at',{ascending:true}).limit(100);
  if(error){Alert.alert('تعذر فتح المحادثة',error.message);return;}setMessages(data||[]);
  await supabase.from('conversation_members').update({last_read_at:new Date().toISOString()}).eq('conversation_id',conv.id).eq('user_id',session.user.id);
 }
 async function respondToRequest(request,status){
  const {error}=await supabase.from('friend_requests').update({status}).eq('id',request.id).eq('receiver_id',session.user.id);
  if(error){Alert.alert('تعذر تحديث طلب الصداقة',error.message);return;}
  setRequests(current=>current.filter(x=>x.id!==request.id));
  if(status==='accepted')Alert.alert('تم قبول الطلب','أصبحتما صديقين في سَنا سودان.');
 }
 async function startConversation(person){
  if(!supabase||!session)return;
  const existing=conversations.find(c=>c.other?.user_id===person.id);
  if(existing){await openConversation(existing);return;}
  const {data:conv,error}=await supabase.from('conversations').insert({kind:'direct',created_by:session.user.id}).select('id,title,kind,last_message_at').single();
  if(error){Alert.alert('تعذر بدء المحادثة',error.message+' — تأكد من تطبيق تحديث قاعدة البيانات.');return;}
  const {error:memberError}=await supabase.from('conversation_members').insert([{conversation_id:conv.id,user_id:session.user.id},{conversation_id:conv.id,user_id:person.id}]);
  if(memberError){Alert.alert('تعذر إضافة المشارك',memberError.message);return;}
  const row={...conv,other:{user_id:person.id,profiles:{display_name:person.display_name,username:person.username}}};
  setConversations(current=>[row,...current]);await openConversation(row);
 }
 async function sendMessage(){
  if(!messageDraft.trim()||!activeConversation||!supabase||!session)return;
  const body=messageDraft.trim();
  const {data,error}=await supabase.from('messages').insert({conversation_id:activeConversation.id,sender_id:session.user.id,body}).select('id,sender_id,body,created_at').single();
  if(error){Alert.alert('تعذر إرسال الرسالة',error.message);return;}
  setMessages(current=>[...current,data]);setMessageDraft('');
  await supabase.from('conversations').update({last_message_at:new Date().toISOString()}).eq('id',activeConversation.id);
 }
 async function runSearch(){
  const term=searchTerm.trim();
  if(!term){Alert.alert('البحث','اكتب اسماً أو كلمة للبحث أولاً.');return;}
  if(!supabase||!session){Alert.alert('يلزم تسجيل الدخول');return;}
  setSearching(true);setSearchResults({users:[],posts:[]});
  try{
   // Run independent queries instead of fragile embedded PostgREST joins.
   const [byName,byUser,postRows]=await Promise.all([
    supabase.from('profiles').select('id,display_name,username,avatar_url,verified_until').neq('id',session.user.id).ilike('display_name','%'+term+'%').limit(30),
    supabase.from('profiles').select('id,display_name,username,avatar_url,verified_until').neq('id',session.user.id).ilike('username','%'+term+'%').limit(30),
    supabase.from('posts').select('id,user_id,body,created_at').ilike('body','%'+term+'%').order('created_at',{ascending:false}).limit(30)
   ]);
   if(byName.error)throw byName.error;
   if(byUser.error)throw byUser.error;
   if(postRows.error)throw postRows.error;
   const userMap=new Map([...(byName.data||[]),...(byUser.data||[])].map(u=>[u.id,u]));
   const rows=postRows.data||[],postUserIds=[...new Set(rows.map(p=>p.user_id))],postIds=rows.map(p=>p.id);
   const [postProfiles,postLikes,postComments]=await Promise.all([
    postUserIds.length?supabase.from('profiles').select('id,display_name,username,avatar_url,verified_until').in('id',postUserIds):Promise.resolve({data:[],error:null}),
    postIds.length?supabase.from('likes').select('post_id').in('post_id',postIds):Promise.resolve({data:[],error:null}),
    postIds.length?supabase.from('comments').select('post_id').in('post_id',postIds):Promise.resolve({data:[],error:null})
   ]);
   if(postProfiles.error)throw postProfiles.error;
   if(postLikes.error)throw postLikes.error;
   if(postComments.error)throw postComments.error;
   const profileMap=Object.fromEntries((postProfiles.data||[]).map(p=>[p.id,p]));
   const likeCounts={},commentCounts={};
   for(const item of postLikes.data||[])likeCounts[item.post_id]=(likeCounts[item.post_id]||0)+1;
   for(const item of postComments.data||[])commentCounts[item.post_id]=(commentCounts[item.post_id]||0)+1;
   const foundPosts=rows.map(p=>{
    const author=profileMap[p.user_id]||{};
    return {id:p.id,user_id:p.user_id,name:author.display_name||'عضو سَنا سودان',handle:author.username?'@'+author.username:'',avatar_url:author.avatar_url||null,body:p.body,media:[],likes:likeCounts[p.id]||0,comments:commentCounts[p.id]||0,time:new Date(p.created_at).toLocaleDateString('ar')};
   });
   setSearchResults({users:[...userMap.values()],posts:foundPosts});
  }catch(e){console.warn('SANA search:',e?.message||e);Alert.alert('تعذر البحث',e?.message||'تحقق من الاتصال وحاول مرة أخرى.');}
  finally{setSearching(false);}
 }
 async function markNotificationRead(n){
  if(n.is_read)return;
  const {error}=await supabase.from('notifications').update({is_read:true}).eq('id',n.id);
  if(error){Alert.alert('تعذر تحديث الإشعار',error.message);return;}
  setNotifications(current=>current.map(item=>item.id===n.id?{...item,is_read:true}:item));
 }
 async function authAction(){
  if(!isSupabaseConfigured){Alert.alert('الربط غير مكتمل','لازم نربط مشروع Supabase ونضبط البريد الإلكتروني أولاً.');return;}
  setBusy(true);setNotice('');
  try{
   if(mode==='verify-email'){
    const code=verificationCode.trim();
    if(!/^\d{6,8}$/.test(code))throw new Error('أدخل رمز التحقق المكوّن من 6 إلى 8 أرقام.');
    const {data,error}=await supabase.auth.verifyOtp({email:email.trim(),token:code,type:'signup'});
    if(error)throw error;
    if(data.session)setSession(data.session);
    setMode('login');setVerificationCode('');
    setNotice('تم تأكيد بريدك الإلكتروني بنجاح. يمكنك الآن تسجيل الدخول.');
    return;
   }
   if(!email.trim()||!password.trim())throw new Error('أدخل البريد الإلكتروني وكلمة المرور.');
   if(password.length<8)throw new Error('استخدم كلمة مرور من 8 أحرف على الأقل.');
   if(mode==='signup'){
    if(!fullName.trim())throw new Error('اكتب اسمك الظاهر.');
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:fullName.trim(),username:username.trim()||null}}});
    if(error)throw error;
    if(data.session){setSession(data.session);}
    else{setMode('verify-email');setNotice('أرسلنا رمز تحقق إلى بريدك. أدخله هنا لتفعيل الحساب.');}
   }else if(mode==='reset'){
    const {error}=await supabase.auth.resetPasswordForEmail(email.trim());if(error)throw error;setNotice('إذا كان البريد مسجلاً، ستصلك رسالة لاستعادة كلمة المرور.');
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setSession(data.session);
   }
  }catch(e){Alert.alert('تعذر إكمال العملية',e.message||'حصل خطأ، حاول مرة أخرى.');}
  finally{setBusy(false);}
 }
 async function resendSignupCode(){
  if(!email.trim())return;
  setBusy(true);
  try{const {error}=await supabase.auth.resend({type:'signup',email:email.trim()});if(error)throw error;Alert.alert('تم الإرسال','راجع بريدك الإلكتروني للحصول على رمز جديد.');}
  catch(e){Alert.alert('تعذر إرسال الرمز',e.message||'حاول مرة أخرى بعد قليل.');}
  finally{setBusy(false);}
 }
 async function addStory(){
  if(!supabase||!session){Alert.alert('يلزم تسجيل الدخول');return;}
  setStoryBusy(true);
  let uploadedPath=null,createdStoryId=null;
  try{
   const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
   if(!permission.granted)throw new Error('اسمح للتطبيق بالوصول إلى الصور والفيديوهات من إعدادات الهاتف.');
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images','videos'],allowsMultipleSelection:false,quality:0.85,videoMaxDuration:30});
   if(result.canceled)return;
   const asset=result.assets?.[0];
   if(!asset?.uri)throw new Error('تعذر قراءة الملف المختار من الهاتف.');
   const isVideo=asset.type==='video';
   const fileName=(asset.fileName||asset.uri.split('?')[0].split('/').pop()||'').toLowerCase();
   const ext=fileName.includes('.')?fileName.split('.').pop():'';
   const mime=asset.mimeType||(isVideo?(ext==='mov'?'video/quicktime':'video/mp4'):(ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg'));
   const allowed=['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'];
   if(!allowed.includes(mime))throw new Error('اختر صورة JPG أو PNG أو WEBP أو فيديو MP4 أو MOV.');
   const response=await fetch(asset.uri);const bytes=await response.arrayBuffer();
   if(!bytes?.byteLength)throw new Error('الملف المختار فارغ أو تعذرت قراءته.');
   if(bytes.byteLength>100*1024*1024)throw new Error('حجم القصة أكبر من 100 ميجابايت.');
   const extension=mime==='image/png'?'png':mime==='image/webp'?'webp':mime==='video/quicktime'?'mov':mime==='video/mp4'?'mp4':'jpg';
   uploadedPath=session.user.id+'/stories/'+Date.now().toString(36)+'.'+extension;
   const {error:uploadError}=await supabase.storage.from('arhkaka-media').upload(uploadedPath,bytes,{contentType:mime,upsert:false});
   if(uploadError)throw new Error('تعذر رفع القصة: '+uploadError.message);
   const {data:storyRow,error:insertError}=await supabase.from('stories').insert({user_id:session.user.id,storage_path:uploadedPath,media_type:isVideo?'video':'image'}).select('id,user_id,storage_path,media_type,caption,created_at,expires_at').single();
   if(insertError)throw new Error(/relation .*stories.* does not exist|could not find the table/i.test(insertError.message)?'ميزة القصص تحتاج تطبيق تحديث قاعدة البيانات 202612160003_sana_engagement_fixes.sql من مجلد supabase/migrations.':insertError.message);
   createdStoryId=storyRow.id;
   const {data:signed,error:signedError}=await supabase.storage.from('arhkaka-media').createSignedUrl(uploadedPath,86400);
   if(signedError||!signed?.signedUrl)throw new Error('تم رفع القصة لكن تعذر عرضها. تحقق من صلاحيات قراءة ملفات القصص في قاعدة البيانات. '+(signedError?.message||''));
   const newStory={...storyRow,url:signed.signedUrl,name:profile?.display_name||'قصتي',avatar_url:profile?.avatar_url||null};
   setStories(current=>[newStory,...current.filter(item=>item.user_id!==session.user.id)]);
   uploadedPath=null;createdStoryId=null;
   Alert.alert('تم النشر','ظهرت قصتك الآن في مربع القصص وستبقى لمدة 24 ساعة.');
   loadData().catch(error=>console.warn('SANA story refresh:',error?.message||error));
  }catch(e){
   if(createdStoryId)await supabase.from('stories').delete().eq('id',createdStoryId);
   if(uploadedPath)await supabase.storage.from('arhkaka-media').remove([uploadedPath]);
   Alert.alert('تعذر إضافة القصة',e?.message||'حاول مرة أخرى.');
  }finally{setStoryBusy(false);}
 }
 async function chooseVerificationReceipt(){
  try{
   const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
   if(!permission.granted){Alert.alert('إذن الصور','اسمح للتطبيق باختيار صورة إشعار التحويل.');return;}
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsMultipleSelection:false,quality:0.85});
   if(!result.canceled&&result.assets?.[0])setVerifyReceipt(result.assets[0]);
  }catch(e){Alert.alert('تعذر اختيار الصورة',e?.message||'حاول مرة أخرى.');}
 }
 async function submitVerificationRequest(){
  if(!verifyReason.trim()||!verifyReceipt){Alert.alert('بيانات ناقصة','اكتب سبب طلب التوثيق وارفع صورة إشعار الدفع.');return;}
  if(!supabase||!session){Alert.alert('يلزم تسجيل الدخول');return;}
  setVerifyBusy(true);
  let requestId=null,receiptPath=null;
  try{
   const {data:created,error:createError}=await supabase.from('verification_requests').insert({user_id:session.user.id,user_name:(verifyName||profile?.display_name||'').trim(),user_email:(verifyEmail||session.user.email||'').trim(),reason:verifyReason.trim(),payment_amount:30000,currency:'SDG'}).select('id,reference_code').single();
   if(createError)throw createError;
   requestId=created.id;
   const ext=(verifyReceipt.fileName||verifyReceipt.uri||'receipt.jpg').split('.').pop().toLowerCase().split('?')[0];
   const mime=verifyReceipt.mimeType||(ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg');
   if(!['image/jpeg','image/png','image/webp'].includes(mime))throw new Error('ارفع صورة بصيغة JPG أو PNG أو WEBP.');
   receiptPath=session.user.id+'/'+requestId+'.'+(mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg');
   const fileResponse=await fetch(verifyReceipt.uri);const fileBuffer=await fileResponse.arrayBuffer();
   const {error:uploadError}=await supabase.storage.from('sana-verification-receipts').upload(receiptPath,fileBuffer,{contentType:mime,upsert:false});
   if(uploadError)throw uploadError;
   const {error:updateError}=await supabase.from('verification_requests').update({receipt_path:receiptPath}).eq('id',requestId);
   if(updateError)throw updateError;
   setVerifyReference(created.reference_code);setVerifyReason('');setVerifyReceipt(null);
   await loadData();
   Alert.alert('تم استلام طلبك','سيتم الرد عليك في أسرع وقت. رقمك المرجعي: '+created.reference_code);
  }catch(e){
   if(requestId)await supabase.from('verification_requests').delete().eq('id',requestId);
   if(receiptPath)await supabase.storage.from('sana-verification-receipts').remove([receiptPath]);
   Alert.alert('تعذر إرسال الطلب',e?.message||'تحقق من الاتصال وحاول مرة أخرى.');
  }finally{setVerifyBusy(false);}
 }
 async function reviewVerificationRequest(requestId,approve){
  setAdminBusy(true);
  const {error}=await supabase.rpc('admin_review_verification_request',{p_request_id:requestId,p_approve:approve,p_note:null});
  setAdminBusy(false);
  if(error){Alert.alert('تعذر تحديث الطلب',error.message);return;}
  await loadData();
  Alert.alert(approve?'تم توثيق الحساب':'تم رفض الطلب',approve?'مُنحت علامة التوثيق لمدة سنة من تاريخ الموافقة.':'تم رفض طلب التوثيق.');
 }
 async function revokeVerificationBadge(userId){
  Alert.alert('سحب علامة التوثيق','هل تريد سحب علامة التوثيق من هذا الحساب؟',[{text:'إلغاء',style:'cancel'},{text:'سحب العلامة',style:'destructive',onPress:async()=>{setAdminBusy(true);const {error}=await supabase.rpc('admin_revoke_verified_badge',{p_user_id:userId,p_note:'تم سحب التوثيق بواسطة الإدارة'});setAdminBusy(false);if(error){Alert.alert('تعذر السحب',error.message);return;}await loadData();Alert.alert('تم','تم سحب علامة التوثيق.');}}]);
 }
 async function chooseMedia(kind){
  try{
   const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
   if(!permission.granted){Alert.alert('إذن الصور','اسمح للتطبيق بالوصول إلى الصور والفيديوهات من إعدادات الهاتف.');return;}
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:kind==='image'?['images']:['videos'],allowsMultipleSelection:true,selectionLimit:4,quality:0.8,videoMaxDuration:90});
   if(result.canceled)return;
   const incoming=result.assets||[];
   if(incoming.length+selectedMedia.length>4){Alert.alert('حد الملفات','يمكنك إضافة 4 ملفات كحد أقصى للمنشور.');return;}
   if(incoming.some(a=>a.fileSize&&a.fileSize>100*1024*1024)){Alert.alert('حجم الملف','حجم الملف أكبر من الحد المسموح به (100 ميجابايت).');return;}
   setSelectedMedia(current=>[...current,...incoming.map(a=>({...a,kind:a.type==='video'?'video':'image'}))]);
  }catch(e){Alert.alert('تعذر فتح المعرض',e.message||'حاول مرة أخرى.');}
 }
 async function publish(){
  if(!draft.trim()&&!selectedMedia.length)return;
  if(!supabase||!session){Alert.alert('يلزم تسجيل الدخول');return;}
  setUploading(true);
  const uploaded=[];
  let currentStage='تجهيز الملفات';
  let postId=null;
  try{
   for(let i=0;i<selectedMedia.length;i++){
    const asset=selectedMedia[i];
    currentStage=asset.kind==='video'?'رفع الفيديو':'رفع الصورة';
    const fileName=(asset.fileName||asset.uri?.split('?')[0]?.split('/').pop()||'').toLowerCase();
    const sourceExt=fileName.includes('.')?fileName.split('.').pop():'';
    const sourceMime=(asset.mimeType||'').toLowerCase();
    const mime=sourceMime || (asset.kind==='video'
      ?(sourceExt==='mov'?'video/quicktime':'video/mp4')
      :(sourceExt==='png'?'image/png':sourceExt==='webp'?'image/webp':'image/jpeg'));
    const extension=mime==='image/png'?'png':mime==='image/webp'?'webp':mime==='video/quicktime'?'mov':mime==='video/mp4'?'mp4':mime==='image/jpeg'?'jpg':'';
    const allowed=['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'];
    if(!allowed.includes(mime))throw new Error('نوع الملف غير مدعوم ('+(mime||'غير معروف')+'). اختر صورة JPG أو PNG أو WEBP أو فيديو MP4 أو MOV.');
    if((asset.fileSize||0)>100*1024*1024)throw new Error('حجم الملف أكبر من 100 ميجابايت.');
    if(!asset.uri)throw new Error('تعذر الوصول إلى الملف المختار من الهاتف. أعد اختياره من المعرض.');
    const response=await fetch(asset.uri);
    const fileData=await response.arrayBuffer();
    if(!fileData||fileData.byteLength===0)throw new Error('الملف المختار فارغ أو تعذر قراءته من الهاتف.');
    if(fileData.byteLength>100*1024*1024)throw new Error('حجم الملف أكبر من 100 ميجابايت.');
    const path=session.user.id+'/'+Date.now().toString(36)+'_'+i+'.'+extension;
    const {error:uploadError}=await supabase.storage.from('arhkaka-media').upload(path,fileData,{contentType:mime,upsert:false});
    if(uploadError)throw new Error('فشل رفع الملف إلى التخزين: '+uploadError.message);
    uploaded.push({storage_path:path,media_type:asset.kind,mime_type:mime,byte_size:fileData.byteLength,position:i});
   }
   currentStage='حفظ المنشور';
   const {data:post,error:postError}=await supabase.from('posts').insert({user_id:session.user.id,body:draft.trim()||' '}).select('id,user_id,body,created_at').single();
   if(postError)throw new Error('تم تجهيز الوسائط لكن تعذر حفظ المنشور: '+postError.message);
   postId=post.id;
   if(uploaded.length){
    currentStage='ربط الصور والفيديوهات بالمنشور';
    const {error:mediaError}=await supabase.from('post_media').insert(uploaded.map(m=>({post_id:post.id,owner_id:session.user.id,...m})));
    if(mediaError)throw new Error('تم رفع الملف لكن تعذر ربطه بالمنشور: '+mediaError.message);
   }
   setDraft('');setSelectedMedia([]);
   currentStage='تحديث الصفحة';
   await loadData();
   Alert.alert('تم النشر','تم نشر منشورك ووسائطه بنجاح.');
  }catch(e){
   if(postId)await supabase.from('posts').delete().eq('id',postId);
   if(uploaded.length)await supabase.storage.from('arhkaka-media').remove(uploaded.map(m=>m.storage_path));
   const detail=e?.message||'خطأ غير معروف';
   const hint=/bucket|not found/i.test(detail)?'\n\nتأكد من إنشاء bucket باسم arhkaka-media وتشغيل ملف supabase/storage.sql.':/row-level security|permission|unauthorized|403/i.test(detail)?'\n\nيبدو أن صلاحيات التخزين أو قاعدة البيانات غير مطبقة. شغّل ملف supabase/storage.sql وسياسات post_media في Supabase.':/network|fetch|timeout|offline/i.test(detail)?'\n\nتحقق من اتصال الإنترنت ثم أعد المحاولة.':'';
   Alert.alert('تعذر النشر أثناء: '+currentStage,detail+hint);
  }finally{setUploading(false);}
 }
 const REACTION_OPTIONS=[{key:'heart',emoji:'❤️'},{key:'laugh',emoji:'😂'},{key:'angry',emoji:'😡'},{key:'cry',emoji:'😢'},{key:'like',emoji:'👍'}];
 async function selectReaction(p,type){
  setReactionPicker(null);
  if(String(p.id).startsWith('s')){Alert.alert('منشور مقترح','التفاعلات متاحة على منشورات الأعضاء.');return;}
  if(!supabase||!session)return;
  const previous=reactionByPost[p.id]||(liked.includes(p.id)?'like':null),remove=previous===type;
  try{
   const result=remove
    ?await supabase.from('post_reactions').delete().eq('post_id',p.id).eq('user_id',session.user.id)
    :await supabase.from('post_reactions').upsert({post_id:p.id,user_id:session.user.id,reaction_type:type},{onConflict:'post_id,user_id'});
   if(result.error)throw result.error;
   setLiked(current=>type==='like'?(remove?current.filter(id=>id!==p.id):current.includes(p.id)?current:[...current,p.id]):previous==='like'?current.filter(id=>id!==p.id):current);
   setReactionByPost(current=>{const next={...current};if(remove)delete next[p.id];else next[p.id]=type;return next;});
   setPosts(current=>current.map(item=>{
    if(item.id!==p.id)return item;
    const counts={...(item.reactions||{})};
    if(previous)counts[previous]=Math.max(0,(counts[previous]||0)-1);
    if(!remove)counts[type]=(counts[type]||0)+1;
    return {...item,likes:Math.max(0,(item.likes||0)+(type==='like'?(remove?-1:1):(previous==='like'?-1:0))),reactions:counts};
   }));
   if(!remove)setReactionBurst({postId:p.id,emoji:REACTION_OPTIONS.find(x=>x.key===type)?.emoji||'👍',nonce:Date.now()});
  }catch(error){
   Alert.alert('تعذر حفظ التفاعل',error?.message||'فشل الاتصال بقاعدة البيانات. طبّق تحديث التفاعلات ثم حاول مجدداً.');
  }
 }
 async function likePost(p){selectReaction(p,'like');}
 async function toggleFollow(personId){
  if(!supabase||!session)return;const exists=following.includes(personId);
  const result=exists?await supabase.from('followers').delete().eq('follower_id',session.user.id).eq('followed_id',personId):await supabase.from('followers').insert({follower_id:session.user.id,followed_id:personId});
  if(result.error){Alert.alert('تعذر تحديث المتابعة',result.error.message);return;}
  setFollowing(current=>exists?current.filter(x=>x!==personId):[...current,personId]);
 }
 async function toggleSavePost(postId){
  if(!supabase||!session)return;const exists=savedPosts.includes(postId);
  const result=exists?await supabase.from('saved_posts').delete().eq('user_id',session.user.id).eq('post_id',postId).select('post_id').maybeSingle():await supabase.from('saved_posts').insert({user_id:session.user.id,post_id:postId}).select('post_id').single();
  if(result.error){Alert.alert('تعذر حفظ المنشور',result.error.message+'\\nتأكد من تشغيل تحديث المحفوظات في Supabase.');return;}
  setSavedPosts(current=>exists?current.filter(x=>x!==postId):current.includes(postId)?current:[...current,postId]);
  Alert.alert(exists?'تم إلغاء الحفظ':'تم الحفظ',exists?'أزلنا المنشور من محفوظاتك.':'تم حفظ المنشور. ستجده في القائمة > المحفوظات.');
 }
 async function sharePost(p){
  const link='sanasudan://post/'+encodeURIComponent(p.id);
  try{await Share.share({title:'مشاركة منشور سَنا سودان',message:'منشور على سَنا سودان\\n\\n'+(p.body||'منشور وسائط')+'\\n\\nافتح المنشور داخل تطبيق سَنا سودان: '+link});}
  catch(error){Alert.alert('تعذرت المشاركة',error?.message||'حاول مرة أخرى.');}
 }
 async function chooseProfileImage(field){
  if(!supabase||!session)return;
  try{
   const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
   if(!permission.granted)throw new Error('اسمح لسَنا سودان بالوصول إلى الصور من إعدادات الهاتف.');
   const picked=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:field==='cover_url'?[16,9]:[1,1],quality:0.85});
   if(picked.canceled)return;
   const asset=picked.assets?.[0];if(!asset?.uri)throw new Error('تعذر قراءة الصورة المختارة.');
   const response=await fetch(asset.uri);const bytes=await response.arrayBuffer();
   if(!bytes?.byteLength)throw new Error('الصورة فارغة أو تعذرت قراءتها.');
   if(bytes.byteLength>12*1024*1024)throw new Error('اختر صورة أقل من 12 ميجابايت.');
   const ext=(asset.fileName||'').toLowerCase().endsWith('.png')?'png':'jpg';
   const path=session.user.id+'/'+(field==='cover_url'?'cover':'avatar')+'_'+Date.now()+'.'+ext;
   const mime=ext==='png'?'image/png':'image/jpeg';
   const {error:uploadError}=await supabase.storage.from('sana-avatars').upload(path,bytes,{contentType:mime,upsert:false});
   if(uploadError)throw uploadError;
   const publicUrl=supabase.storage.from('sana-avatars').getPublicUrl(path).data.publicUrl;
   const {data,error}=await supabase.from('profiles').update({[field]:publicUrl,updated_at:new Date().toISOString()}).eq('id',session.user.id).select().single();
   if(error)throw error;
   setProfile(data);Alert.alert('تم التحديث',field==='cover_url'?'تم تغيير صورة الغلاف.':'تم تغيير الصورة الشخصية.');
  }catch(error){Alert.alert('تعذر تغيير الصورة',error?.message||'تحقق من تشغيل تحديث صور الملف الشخصي في Supabase.');}
 }
 async function reportPost(p){
  const {error}=await supabase.from('reports').insert({reporter_id:session.user.id,target_type:'post',target_id:p.id,reason:'إبلاغ عن إساءة أو محتوى مخالف'});
  if(error){Alert.alert('تعذر إرسال البلاغ',error.message);return;}Alert.alert('تم استلام البلاغ','سنراجع المنشور وفق إرشادات المجتمع.');
 }
 async function blockAuthor(p){
  const {error}=await supabase.from('blocked_users').insert({blocker_id:session.user.id,blocked_id:p.user_id});
  if(error&&error.code!=='23505'){Alert.alert('تعذر الحظر',error.message);return;}setPosts(current=>current.filter(x=>x.user_id!==p.user_id));Alert.alert('تم حظر الحساب','لن تظهر منشورات هذا الحساب في خلاصتك.');
 }
 function postMenu(p){
  Alert.alert('خيارات المنشور','اختر الإجراء المطلوب.',[
   {text:'إبلاغ عن إساءة',onPress:()=>reportPost(p)},
   {text:'حظر صاحب المنشور',style:'destructive',onPress:()=>Alert.alert('تأكيد الحظر','هل تريد حظر هذا الحساب؟',[{text:'إلغاء',style:'cancel'},{text:'حظر',style:'destructive',onPress:()=>blockAuthor(p)}])},
   {text:'إخفاء المنشور',onPress:()=>setHiddenPosts(current=>[...current,p.id])},
   {text:'مشاركة المنشور',onPress:()=>sharePost(p)},
   {text:'إلغاء',style:'cancel'}
  ]);
 }
 async function updatePrivacy(value){
  if(!supabase||!session)return;
  const {data,error}=await supabase.from('profiles').update({profile_visibility:value,updated_at:new Date().toISOString()}).eq('id',session.user.id).select().single();
  if(error||!data){Alert.alert('تعذر حفظ الخصوصية',error?.message||'لم يتم تأكيد حفظ الإعداد.');return;}
  setProfile(data);Alert.alert('تم الحفظ','تم تحديث خصوصية ملفك ومنشوراتك وفق الإعداد الجديد.');
 }
 async function saveProfile(){
  if(!supabase||!session)return;
  const {data,error}=await supabase.from('profiles').update({display_name:editName.trim(),bio:editBio.trim(),updated_at:new Date().toISOString()}).eq('id',session.user.id).select().single();
  if(error){Alert.alert('تعذر الحفظ',error.message);return false;}setProfile(data);Alert.alert('تم الحفظ','تم تحديث ملفك الشخصي.');return true;
 }
 async function openComments(postId){
  setCommentFor(postId);setCommentText('');setCommentLoading(true);
  const {data,error}=await supabase.from('comments').select('id,body,user_id,created_at').eq('post_id',postId).order('created_at',{ascending:true}).limit(100);
  if(error){setCommentLoading(false);Alert.alert('تعذر تحميل التعليقات',error.message);return;}
  const rows=data||[],userIds=[...new Set(rows.map(x=>x.user_id))];
  const authors=userIds.length?await supabase.from('profiles').select('id,display_name,avatar_url,verified_until').in('id',userIds):{data:[],error:null};
  const authorMap=Object.fromEntries((authors.data||[]).map(x=>[x.id,x]));
  setComments(current=>({...current,[postId]:rows.map(row=>({...row,name:authorMap[row.user_id]?.display_name||(row.user_id===session.user.id?profile?.display_name:'عضو سَنا سودان')||'عضو سَنا سودان',avatar_url:authorMap[row.user_id]?.avatar_url||null,verified_until:authorMap[row.user_id]?.verified_until||null}))}));
  setCommentLoading(false);
 }
 async function addComment(){
  const body=commentText.trim();if(!body||!commentFor||!supabase||!session||commentBusy)return;
  setCommentBusy(true);
  if(body.length>2000){setCommentBusy(false);Alert.alert('التعليق طويل','الحد الأقصى للتعليق 2000 حرف.');return;}
  const postId=commentFor;
  const {data,error}=await supabase.from('comments').insert({post_id:postId,user_id:session.user.id,body}).select('id,body,user_id,created_at').single();
  setCommentBusy(false);
  if(error||!data){Alert.alert('تعذر التعليق',error?.message||'لم نتأكد من حفظ التعليق. حاول مرة أخرى.');return;}
  const row={...data,name:profile?.display_name||'أنت',avatar_url:profile?.avatar_url||null};
  setComments(current=>({...current,[postId]:[...(current[postId]||[]),row]}));
  setPosts(current=>current.map(p=>p.id===postId?{...p,comments:(p.comments||0)+1}:p));setCommentText('');
 }
 async function submitFeedback(){if(!feedbackSubject.trim()||feedbackMessage.trim().length<5){Alert.alert('أكمل البيانات','اكتب عنواناً ورسالة لا تقل عن 5 أحرف.');return;}const {error}=await supabase.from('user_feedback').insert({user_id:session.user.id,kind:feedbackKind,subject:feedbackSubject.trim(),message:feedbackMessage.trim()});if(error){Alert.alert('تعذر الإرسال',error.message);return;}setFeedbackSubject('');setFeedbackMessage('');Alert.alert('وصلتنا رسالتك','شكراً لمساعدتنا في تطوير سَنا سودان.');}
 async function sendRequest(person){
  if(!supabase||!session)return;
  const {error}=await supabase.from('friend_requests').insert({sender_id:session.user.id,receiver_id:person.id});
  if(error){Alert.alert('تعذر إرسال الطلب',error.code==='23505'?'يوجد طلب صداقة سابق بينكما.':error.message);return;}
  setPeople(current=>current.filter(p=>p.id!==person.id));
  Alert.alert('تم الإرسال','أرسلنا طلب الصداقة إلى '+(person.display_name||'المستخدم')+'.');
 }
 const Avatar=({letter='أ',size=42,uri=null})=><View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'#E8EFF7',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>{uri?<Image source={{uri}} style={{width:size,height:size,borderRadius:size/2}} resizeMode='cover'/>:<Text style={{color:BLUE,fontSize:size*.48,fontWeight:'bold'}}>{letter}</Text>}</View>;
 const Post=({p,videoFeed=false})=>hiddenPosts.includes(p.id)?null:<View key={p.id} style={videoFeed?{height:610,marginBottom:12,backgroundColor:'#030712',borderRadius:16,overflow:'hidden',position:'relative'}:[s.post,{position:'relative'},p.id===sharedPostId?{borderColor:GREEN,borderWidth:2}:null]}>
  {!videoFeed?<><View style={s.postHead}><Avatar letter={(p.name||'ع').slice(0,1)} uri={p.avatar_url}/><View style={{flex:1}}><TouchableOpacity delayLongPress={350} onLongPress={()=>setWelcomeFor(p.name||'صاحبنا')}><View style={{flexDirection:'row',alignItems:'center',gap:4}}><Text style={s.postName}>{p.name}</Text>{p.verified_until&&new Date(p.verified_until)>new Date()?<Ionicons name="checkmark-circle" size={16} color="#1688FF"/>:null}</View></TouchableOpacity><Text style={s.meta}>{p.handle} {p.time?'· '+p.time:''} · 🌐</Text></View>{p.user_id!==session.user.id?<TouchableOpacity onPress={()=>toggleFollow(p.user_id)} style={s.followMini}><Text style={s.followMiniText}>{following.includes(p.user_id)?'✓ تتابعه':'＋ متابعة'}</Text></TouchableOpacity>:null}<TouchableOpacity onPress={()=>postMenu(p)} style={s.menuTap}><Text style={s.more}>⋮</Text></TouchableOpacity></View>{p.tag?<Text style={s.suggested}>✦ {p.tag}</Text>:null}<Text style={s.postBody}>{p.body?.trim()}</Text></>:null}
  {p.media?.filter(item=>!videoFeed||item.media_type==='video').map(item=><MediaItem key={item.id} item={item} fullScreen={videoFeed} onOpen={!videoFeed&&item.media_type==='video'?()=>{setSelectedVideoPostId(p.id);navigateTo('الفيديوهات');}:undefined}/>)}
  {videoFeed?<><View pointerEvents="none" style={{position:'absolute',left:0,right:0,bottom:0,height:175,backgroundColor:'rgba(0,0,0,0.48)'}}/><View style={{position:'absolute',left:12,right:76,bottom:17}}><Text style={{color:'#FFFFFF',fontSize:14,fontWeight:'900',textAlign:'right'}}>{p.name||'عضو سَنا سودان'}</Text>{p.body?.trim()?<Text numberOfLines={3} style={{color:'#FFFFFF',fontSize:13,textAlign:'right',marginTop:5,lineHeight:20}}>{p.body.trim()}</Text>:null}<Text style={{color:'#E7EAF0',fontSize:10,textAlign:'right',marginTop:5}}>{p.handle} {p.time?'· '+p.time:''}</Text></View><View style={{position:'absolute',right:9,bottom:88,alignItems:'center',gap:19}}><TouchableOpacity accessibilityLabel="إعجاب بالفيديو" onPress={()=>selectReaction(p,'like')} style={{alignItems:'center'}}><Ionicons name={(reactionByPost[p.id]==='like'||liked.includes(p.id))?'thumbs-up':'thumbs-up-outline'} size={30} color={(reactionByPost[p.id]==='like'||liked.includes(p.id))?'#FFD45C':'#FFFFFF'}/><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900',marginTop:3}}>{p.likes||0}</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="التعليق على الفيديو" onPress={()=>openComments(p.id)} style={{alignItems:'center'}}><Ionicons name="chatbubble-ellipses-outline" size={29} color="#FFFFFF"/><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900',marginTop:3}}>{p.comments||0}</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="مشاركة الفيديو" onPress={()=>sharePost(p)} style={{alignItems:'center'}}><Ionicons name="share-social-outline" size={29} color="#FFFFFF"/><Text style={{color:'#FFFFFF',fontSize:10,fontWeight:'900',marginTop:3}}>مشاركة</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="حفظ الفيديو" onPress={()=>toggleSavePost(p.id)} style={{alignItems:'center'}}><Ionicons name={savedPosts.includes(p.id)?'bookmark':'bookmark-outline'} size={29} color={savedPosts.includes(p.id)?'#FFD45C':'#FFFFFF'}/><Text style={{color:'#FFFFFF',fontSize:10,fontWeight:'900',marginTop:3}}>حفظ</Text></TouchableOpacity></View></>:<><View style={s.countRow}><Text style={s.meta}>{REACTION_OPTIONS.filter(r=>(p.reactions?.[r.key]||0)>0).map(r=>r.emoji+' '+p.reactions[r.key]).join('  ')||('👍 '+(p.likes||0))} · 💬 {p.comments||0}</Text><Text style={s.meta}>التفاعل مع المنشور</Text></View><View style={s.postActions}><TouchableOpacity accessibilityLabel="إعجاب" delayLongPress={320} onLongPress={()=>setReactionPicker(p.id)} onPress={()=>selectReaction(p,'like')} style={s.actionIcon}><Ionicons name={(reactionByPost[p.id]==='like'||liked.includes(p.id))?'thumbs-up':'thumbs-up-outline'} size={21} color={(reactionByPost[p.id]==='like'||liked.includes(p.id))?BLUE:MUTED}/><Text style={[s.actionLabel,(reactionByPost[p.id]==='like'||liked.includes(p.id))&&{color:BLUE}]}>إعجاب</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="التعليقات" onPress={()=>openComments(p.id)} style={s.actionIcon}><Ionicons name="chatbubble-outline" size={21} color={MUTED}/><Text style={s.actionLabel}>تعليق</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="مشاركة" onPress={()=>sharePost(p)} style={s.actionIcon}><Ionicons name="share-social-outline" size={21} color={MUTED}/><Text style={s.actionLabel}>مشاركة</Text></TouchableOpacity><TouchableOpacity accessibilityLabel="حفظ المنشور" onPress={()=>toggleSavePost(p.id)} style={s.actionIcon}><Ionicons name={savedPosts.includes(p.id)?'bookmark':'bookmark-outline'} size={21} color={savedPosts.includes(p.id)?GREEN:MUTED}/><Text style={s.actionLabel}>حفظ</Text></TouchableOpacity></View></>}
  {reactionPicker===p.id?<View style={{position:'absolute',bottom:55,left:12,zIndex:20,elevation:8,flexDirection:'row',backgroundColor:'#EAF2FF',borderRadius:28,paddingHorizontal:9,paddingVertical:7,shadowColor:'#000',shadowOpacity:0.2,shadowRadius:8,shadowOffset:{width:0,height:3}}}>{REACTION_OPTIONS.map(r=><TouchableOpacity key={r.key} onPress={()=>selectReaction(p,r.key)} style={{paddingHorizontal:5}}><Text style={{fontSize:27}}>{r.emoji}</Text></TouchableOpacity>)}</View>:null}{reactionBurst?.postId===p.id?<FlyingReactions key={reactionBurst.nonce} emoji={reactionBurst.emoji} onDone={()=>setReactionBurst(null)}/>:null}</View>;
 const unreadCount=notifications.filter(n=>!n.is_read).length;
 const commentPost=posts.find(p=>p.id===commentFor);
 const header=<View style={s.top}><TouchableOpacity accessibilityLabel="الإشعارات" style={s.headerBell} onPress={()=>navigateTo('الإشعارات')}><Ionicons name="notifications" size={25} color="#FFFFFF"/>{unreadCount>0?<View style={s.headerBadge}><Text style={s.headerBadgeText}>{unreadCount>9?'9+':unreadCount}</Text></View>:null}</TouchableOpacity><View pointerEvents="none" style={s.headerBrand}><Text style={s.logo}>سَنا سودان</Text></View><View style={s.topActions}><TouchableOpacity accessibilityLabel="البحث" style={s.roundAction} onPress={()=>navigateTo('البحث')}><Ionicons name="search" size={23} color="#FFFFFF"/></TouchableOpacity><TouchableOpacity accessibilityLabel="القائمة" style={s.roundAction} onPress={()=>setDrawerOpen(true)}><Ionicons name="menu" size={25} color="#FFFFFF"/></TouchableOpacity></View></View>;
 const nav=[['الرئيسية','home'],['الأصدقاء','people'],['الفيديوهات','play-circle'],['الإشعارات','notifications'],['الملف الشخصي','person-circle']];
 const globeRotation=globeSpin.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
 if(showIntro)return <SafeAreaView style={{flex:1,backgroundColor:'#061638',alignItems:'center',justifyContent:'center',overflow:'hidden'}}><StatusBar backgroundColor="#061638" barStyle="light-content"/><Image source={require('./assets/sana-splash.png')} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'}}/><View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(2,9,31,0.12)'}}/><Animated.View style={{alignItems:'center',position:'absolute',bottom:115,left:18,right:18,opacity:introOpacity,transform:[{scale:introScale}]}}><Text style={{fontSize:39,fontWeight:'900',color:'#FFFFFF',letterSpacing:1,textShadowColor:'#00152F',textShadowRadius:14,textShadowOffset:{width:0,height:3}}}>سَنا سودان</Text><Text style={{fontSize:18,fontWeight:'900',color:'#F5D477',letterSpacing:4,marginTop:5,textShadowColor:'#00152F',textShadowRadius:10}}>SANA SUDAN</Text><Text style={{fontSize:16,fontWeight:'800',color:'#FFF4D4',marginTop:13,textShadowColor:'#00152F',textShadowRadius:9}}>معاً .. نبني مجتمعنا الأفضل</Text><Text style={{fontSize:10,color:'rgba(255,255,255,0.58)',marginTop:15,letterSpacing:3}}>S A N A</Text></Animated.View><Text style={{position:'absolute',bottom:34,color:'rgba(255,255,255,0.7)',fontSize:11}}>هيا بنا نتواصل</Text></SafeAreaView>;
 if(boot)return <SafeAreaView style={s.center}><ActivityIndicator size="large" color={BLUE}/><Text style={s.meta}>جاري فتح سَنا سودان...</Text></SafeAreaView>;
 if(!session)return <LinearGradient colors={['#061638','#0B2858','#174DA6','#071B49']} start={{x:0,y:0}} end={{x:1,y:1}} style={{flex:1}}><SafeAreaView style={[s.safe,{backgroundColor:'transparent'}]}><StatusBar backgroundColor="#071B49" barStyle="light-content"/><View style={s.authTop}><Text style={s.authLogo}>سَنا سودان</Text><Text style={s.authTag}>هيا بنا نتواصل</Text></View><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}><ScrollView contentContainerStyle={s.authWrap}><View style={s.authCard}><Text style={s.authTitle}>{mode==='signup'?'إنشاء حساب جديد':mode==='reset'?'استعادة كلمة المرور':mode==='verify-email'?'تأكيد البريد الإلكتروني':'مرحباً بعودتك'}</Text><Text style={s.authSub}>{mode==='verify-email'?'أدخل الرمز الذي أرسلناه إلى بريدك الإلكتروني':mode==='signup'?'انضم لمجتمع سَنا سودان':'سجّل دخولك لمتابعة مجتمعك'}</Text>{mode==='signup'?<><TextInput placeholderTextColor={MUTED} style={s.field} placeholder="الاسم الكامل" value={fullName} onChangeText={setFullName}/><TextInput placeholderTextColor={MUTED} style={s.field} placeholder="اسم المستخدم (اختياري)" value={username} onChangeText={setUsername} autoCapitalize="none"/></>:null}{mode==='verify-email'?<><Text style={s.meta}>{email}</Text><TextInput placeholderTextColor={MUTED} style={s.field} placeholder="رمز التحقق" value={verificationCode} onChangeText={setVerificationCode} keyboardType="number-pad" maxLength={8}/></>:<><TextInput placeholderTextColor={MUTED} style={s.field} placeholder="البريد الإلكتروني" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"/>{mode!=='reset'?<TextInput placeholderTextColor={MUTED} style={s.field} placeholder="كلمة المرور (8 أحرف على الأقل)" value={password} onChangeText={setPassword} secureTextEntry/>:null}</>}<TouchableOpacity style={s.primary} onPress={authAction} disabled={busy}>{busy?<ActivityIndicator color={WHITE}/>:<Text style={s.primaryText}>{mode==='signup'?'إنشاء الحساب':mode==='verify-email'?'تأكيد الرمز وفتح الحساب':mode==='reset'?'إرسال رابط الاستعادة':'تسجيل الدخول'}</Text>}</TouchableOpacity>{mode==='verify-email'?<TouchableOpacity style={s.logout} onPress={resendSignupCode} disabled={busy}><Text style={s.link}>إعادة إرسال رمز التحقق</Text></TouchableOpacity>:null}{notice?<Text style={s.notice}>{notice}</Text>:null}<View style={s.authLinks}>{mode==='login'?<><TouchableOpacity onPress={()=>setMode('reset')}><Text style={s.link}>نسيت كلمة المرور؟</Text></TouchableOpacity><TouchableOpacity onPress={()=>setMode('signup')}><Text style={s.link}>إنشاء حساب جديد</Text></TouchableOpacity></>:<TouchableOpacity onPress={()=>{setMode('login');setNotice('');setVerificationCode('');}}><Text style={s.link}>العودة لتسجيل الدخول</Text></TouchableOpacity>}</View><Text style={s.disclaimer}>{isSupabaseConfigured?'حسابك محمي عبر خدمة المصادقة.':'نسخة الواجهة جاهزة، وتفعيل الحسابات والبريد ينتظر إعداد مفاتيح الخدمة.'}</Text></View></ScrollView></KeyboardAvoidingView></SafeAreaView></LinearGradient>;const feed=posts;
 async function updateFeedbackStatus(feedbackId,status){
  setAdminBusy(true);
  const {data,error}=await supabase.from('user_feedback').update({status}).eq('id',feedbackId).select('id,status').maybeSingle();
  setAdminBusy(false);
  if(error||!data){Alert.alert('تعذر تحديث الرسالة',error?.message||'لم يتم العثور على الرسالة أو لا تملك الصلاحية.');return;}
  setFeedbackItems(current=>current.map(item=>item.id===feedbackId?{...item,status:data.status}:item));
 }
 async function updateReportStatus(reportId,status){
  setAdminBusy(true);
  const {data,error}=await supabase.from('reports').update({status}).eq('id',reportId).select('id,status').maybeSingle();
  setAdminBusy(false);
  if(error||!data){Alert.alert('تعذر تحديث البلاغ',error?.message||'لم يتم العثور على البلاغ أو لا تملك الصلاحية.');return;}
  setReports(current=>current.map(report=>report.id===reportId?{...report,status:data.status}:report));
 }
 const content=()=>{
  if(tab==='طلبات التوثيق'&&!isAdmin)return <View style={s.empty}><Text style={s.sectionTitle}>غير مصرح بالدخول</Text><Text style={s.meta}>هذه الصفحة للإدارة المعتمدة فقط.</Text></View>;
  if(tab==='طلبات التوثيق'&&isAdmin)return <><View style={s.sectionHead}><Text style={s.sectionTitle}>طلبات علامة التوثيق</Text><Text style={s.meta}>{verificationRequests.length} طلب</Text></View>{verificationRequests.length?verificationRequests.map(item=><View key={item.id} style={s.editCard}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{color:BLUE,fontWeight:'900'}}>{item.reference_code}</Text><Text style={[s.meta,{color:item.status==='approved'?'#14804A':item.status==='rejected'?'#B42318':'#9A6700'}]}>{item.status==='approved'?'موثق':item.status==='rejected'?'مرفوض':item.status==='expired'?'منتهي':'قيد المراجعة'}</Text></View><Text style={s.postName}>{item.user_name}</Text><Text style={s.meta}>{item.user_email}</Text><Text style={s.postBody}>{item.reason}</Text><Text style={s.meta}>تاريخ الطلب: {new Date(item.created_at).toLocaleString('ar')}</Text>{item.receipt_url?<Image source={{uri:item.receipt_url}} resizeMode="contain" style={{width:'100%',height:230,marginTop:10,borderRadius:10,backgroundColor:'#EAF0FF'}}/>:<Text style={s.meta}>لم يتم إرفاق إشعار</Text>}{item.status==='pending'?<View style={{flexDirection:'row',gap:8,marginTop:12}}><TouchableOpacity disabled={adminBusy} style={[s.primary,{flex:1,backgroundColor:'#16804A'}]} onPress={()=>reviewVerificationRequest(item.id,true)}><Text style={s.primaryText}>موافقة وتوثيق سنة</Text></TouchableOpacity><TouchableOpacity disabled={adminBusy} style={[s.primary,{flex:1,backgroundColor:'#B42318'}]} onPress={()=>reviewVerificationRequest(item.id,false)}><Text style={s.primaryText}>رفض الطلب</Text></TouchableOpacity></View>:item.verified_until?<><Text style={[s.meta,{color:BLUE,fontWeight:'900'}]}>تنتهي العلامة: {new Date(item.verified_until).toLocaleDateString('ar')}</Text><TouchableOpacity disabled={adminBusy} style={[s.primary,{backgroundColor:'#B42318'}]} onPress={()=>revokeVerificationBadge(item.user_id)}><Text style={s.primaryText}>سحب علامة التوثيق</Text></TouchableOpacity></>:null}</View>):<View style={s.empty}><Text style={s.sectionTitle}>لا توجد طلبات توثيق</Text></View>}</>;
  if(tab==='الإدارة'&&!isAdmin)return <View style={s.editCard}><Text style={s.sectionTitle}>لوحة الإدارة محمية</Text><Text style={s.postBody}>لم يتم تأكيد صلاحية المدير لهذا الحساب. تأكد من تشغيل تحديث إدارة سَنا ومنح الصلاحية للبريد الصحيح.</Text></View>;
  if(tab==='الإدارة'&&isAdmin)return <><View style={s.sectionHead}><Text style={s.sectionTitle}>لوحة إدارة سَنا سودان</Text><Text style={s.meta}>دخول موثّق بصلاحية المدير من قاعدة البيانات</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>ملخص المنصة</Text><View style={{flexDirection:'row',justifyContent:'space-between',marginTop:12}}><View style={{backgroundColor:'#E8F1FC',borderRadius:12,padding:12,flex:1,marginHorizontal:3}}><Text style={{color:BLUE,fontSize:23,fontWeight:'900',textAlign:'center'}}>{people.length+1}</Text><Text style={s.meta}>الأعضاء</Text></View><View style={{backgroundColor:'#E8F1FC',borderRadius:12,padding:12,flex:1,marginHorizontal:3}}><Text style={{color:BLUE,fontSize:23,fontWeight:'900',textAlign:'center'}}>{posts.length}</Text><Text style={s.meta}>المنشورات</Text></View><View style={{backgroundColor:'#E8F1FC',borderRadius:12,padding:12,flex:1,marginHorizontal:3}}><Text style={{color:BLUE,fontSize:23,fontWeight:'900',textAlign:'center'}}>{requests.length}</Text><Text style={s.meta}>الطلبات</Text></View></View><Text style={[s.meta,{marginTop:9}]}>هذه أعداد البيانات المحمّلة حالياً وليست إحصاءً شاملاً لقاعدة البيانات.</Text><TouchableOpacity style={s.primary} disabled={adminBusy} onPress={async()=>{setAdminBusy(true);await loadData();setAdminBusy(false);Alert.alert('تم التحديث','تم تحديث البيانات المتاحة للوحة الإدارة.');}}>{adminBusy?<ActivityIndicator color={WHITE}/>:<Text style={s.primaryText}>تحديث بيانات اللوحة</Text>}</TouchableOpacity></View><View style={s.sectionHead}><Text style={s.sectionTitle}>إدارة الأعضاء</Text><Text style={s.meta}>حسابات حقيقية من قاعدة البيانات</Text></View>{[{id:session.user.id,display_name:profile?.display_name||'حسابي',username:profile?.username,avatar_url:profile?.avatar_url,isSelf:true},...people].map(person=><View key={person.id} style={s.person}><Avatar size={46} letter={(person.display_name||'ع').slice(0,1)} uri={person.avatar_url}/><View style={{flex:1}}><Text style={s.postName}>{person.display_name||'عضو سَنا سودان'}</Text><Text style={s.meta}>{person.username?'@'+person.username:person.isSelf?'حساب المدير':'عضو'}</Text></View>{person.isSelf?<Text style={{color:GREEN,fontWeight:'900',fontSize:11}}>المدير</Text>:<Text style={s.meta}>عضو</Text>}</View>)}<View style={s.sectionHead}><Text style={s.sectionTitle}>إدارة المنشورات</Text></View>{posts.length?posts.map(p=><View key={p.id} style={s.post}><View style={s.postHead}><Avatar size={38} letter={(p.name||'ع').slice(0,1)} uri={p.avatar_url}/><View style={{flex:1}}><Text style={s.postName}>{p.name||'عضو'}</Text><Text style={s.meta}>{p.handle||'منشور عضو'}</Text></View></View><Text style={s.postBody}>{p.body||'منشور وسائط'}</Text><TouchableOpacity style={[s.primary,{backgroundColor:'#A52A2A'}]} disabled={adminBusy} onPress={()=>Alert.alert('حذف المنشور','هل تريد حذف هذا المنشور نهائياً؟',[{text:'إلغاء',style:'cancel'},{text:'حذف',style:'destructive',onPress:async()=>{setAdminBusy(true);const {error}=await supabase.rpc('admin_delete_post',{p_post_id:p.id});setAdminBusy(false);if(error){Alert.alert('تعذر الحذف',error.message);return;}setPosts(current=>current.filter(x=>x.id!==p.id));Alert.alert('تم','حُذف المنشور.');}}])}><Text style={s.primaryText}>حذف المنشور</Text></TouchableOpacity></View>):<View style={s.empty}><Text style={s.sectionTitle}>لا توجد منشورات</Text></View>}<View style={s.sectionHead}><Text style={s.sectionTitle}>بلاغات الأعضاء</Text><Text style={s.meta}>{reports.length} بلاغ محمّل</Text></View>{reports.length?reports.map(report=><View key={report.id} style={s.editCard}><Text style={s.postName}>بلاغ عن {report.target_type==='user'?'عضو':report.target_type==='post'?'منشور':report.target_type==='comment'?'تعليق':report.target_type==='group'?'مجموعة':'صفحة'}</Text><Text style={s.postBody}>{report.reason}</Text>{report.details?<Text style={s.meta}>{report.details}</Text>:null}<Text style={s.meta}>الحالة: {report.status} · {new Date(report.created_at).toLocaleDateString('ar')}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:10}}>{[['reviewing','قيد المراجعة'],['resolved','تم الحل'],['dismissed','رفض البلاغ']].filter(([status])=>status!==report.status).map(([status,label])=><TouchableOpacity key={status} disabled={adminBusy} onPress={()=>updateReportStatus(report.id,status)} style={{backgroundColor:status==='dismissed'?'#F3E6E6':'#E8F1FC',paddingVertical:9,paddingHorizontal:12,borderRadius:9}}><Text style={{color:status==='dismissed'?'#9A3434':BLUE,fontWeight:'800',fontSize:11}}>{label}</Text></TouchableOpacity>)}</View></View>):<View style={s.empty}><Text style={s.sectionTitle}>لا توجد بلاغات حالياً</Text><Text style={s.meta}>ستظهر البلاغات الحقيقية هنا عند إرسالها.</Text></View>}<View style={s.sectionHead}><Text style={s.sectionTitle}>رسائل واقتراحات الأعضاء</Text><Text style={s.meta}>{feedbackItems.length} رسالة محمّلة</Text></View>{feedbackItems.length?feedbackItems.map(item=><View key={item.id} style={s.editCard}><Text style={s.postName}>{item.subject}</Text><Text style={s.meta}>{item.kind==='bug'?'بلاغ عن مشكلة':item.kind==='complaint'?'شكوى':'اقتراح'} · {item.status}</Text><Text style={s.postBody}>{item.message}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:10}}>{[['reviewing','قيد المراجعة'],['resolved','تم الحل'],['closed','إغلاق']].filter(([status])=>status!==item.status).map(([status,label])=><TouchableOpacity key={status} disabled={adminBusy} onPress={()=>updateFeedbackStatus(item.id,status)} style={{backgroundColor:'#E8F1FC',paddingVertical:9,paddingHorizontal:12,borderRadius:9}}><Text style={{color:BLUE,fontWeight:'800',fontSize:11}}>{label}</Text></TouchableOpacity>)}</View></View>):<View style={s.empty}><Text style={s.sectionTitle}>لا توجد رسائل حالياً</Text><Text style={s.meta}>ستظهر هنا اقتراحات الأعضاء والشكاوى والأخطاء.</Text></View>}</>;
  if(tab==='الإدارة'&&!isAdmin)return <View style={s.empty}><Text style={s.sectionTitle}>غير مصرح بالدخول</Text><Text style={s.meta}>هذه الصفحة مخصصة لحساب الإدارة المعتمد فقط.</Text></View>;
  if(tab==='الصفحات'||tab==='المجموعات'){const isPages=tab==='الصفحات';const items=isPages?pages:groups;const joined=isPages?pageMembership:groupMembership;return <><View style={s.editCard}><Text style={s.sectionTitle}>{isPages?'إنشاء صفحة جديدة':'إنشاء مجموعة جديدة'}</Text><Text style={s.meta}>أكمل البيانات ليعرف الأعضاء طبيعة {isPages?'صفحتك':'مجموعتك'}.</Text><TextInput placeholderTextColor={MUTED} value={directoryName} onChangeText={setDirectoryName} placeholder={isPages?'اسم الصفحة':'اسم المجموعة'} style={s.field}/><Text style={[s.meta,{marginTop:13,fontWeight:'900'}]}>ما الغرض من {isPages?'الصفحة':'المجموعة'}؟</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:8}}>{(isPages?['أعمال وتجارية','تعليم وثقافة','أخبار وإعلام','شخصية عامة','خدمات ومبادرات','ترفيه وفنون']:['أصدقاء ومعارف','تعليم ودراسة','عمل ومهنة','هوايات واهتمامات','ألعاب وترفيه','مجتمع محلي']).map(option=><TouchableOpacity key={option} onPress={()=>setDirectoryPurpose(option)} style={{paddingHorizontal:11,paddingVertical:9,borderRadius:18,backgroundColor:directoryPurpose===option?'#0B2858':'#EDF3FF',borderWidth:1,borderColor:directoryPurpose===option?'#D8B65A':LINE}}><Text style={{color:directoryPurpose===option?'#FFFFFF':DARK,fontSize:11,fontWeight:'800'}}>{option}</Text></TouchableOpacity>)}</View><Text style={[s.meta,{marginTop:13,fontWeight:'900'}]}>من يستطيع العثور عليها؟</Text><View style={{flexDirection:'row',gap:8,marginTop:8}}>{[['public','عامة'],['private','خاصة']].map(([value,label])=><TouchableOpacity key={value} onPress={()=>setDirectoryVisibility(value)} style={{flex:1,padding:11,borderRadius:10,alignItems:'center',backgroundColor:directoryVisibility===value?'#0B2858':'#EDF3FF',borderWidth:1,borderColor:directoryVisibility===value?'#D8B65A':LINE}}><Text style={{color:directoryVisibility===value?'#FFFFFF':DARK,fontWeight:'900'}}>{label}</Text></TouchableOpacity>)}</View><TextInput placeholderTextColor={MUTED} value={directoryDescription} onChangeText={setDirectoryDescription} placeholder="اكتب وصفاً يشرح محتواها وما تقدمه..." style={[s.field,{height:90,textAlignVertical:'top'}]} multiline/><TouchableOpacity style={s.primary} disabled={directoryBusy} onPress={()=>createDirectoryItem(isPages?'pages':'groups')}>{directoryBusy?<ActivityIndicator color={WHITE}/>:<Text style={s.primaryText}>إنشاء {isPages?'الصفحة':'المجموعة'}</Text>}</TouchableOpacity></View><View style={s.sectionHead}><Text style={s.sectionTitle}>{isPages?'الصفحات':'المجموعات'} المتاحة</Text></View>{items.length?<View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:10}}>{items.map(item=><View key={item.id} style={{width:'48.5%',backgroundColor:WHITE,borderRadius:14,overflow:'hidden',borderWidth:1,borderColor:LINE,marginBottom:2}}><View style={{height:86,backgroundColor:isPages?'#0B3FBC':'#08265F',alignItems:'center',justifyContent:'center',borderBottomWidth:3,borderColor:'#F2C94C'}}><Ionicons name={isPages?'flag':'people-circle'} size={43} color="#FFFFFF"/><Text style={{position:'absolute',bottom:7,right:9,color:'#FFFFFF',fontSize:10,fontWeight:'900'}}>{item.is_public?'عامة':'خاصة'}</Text></View><View style={{padding:10}}><Text numberOfLines={1} style={[s.postName,{fontSize:13}]}>{isPages?item.title:item.name}</Text><Text numberOfLines={3} style={[s.meta,{minHeight:42,textAlign:'right'}]}>{item.description||'مساحة جديدة في مجتمع سَنا سودان'}</Text><Text style={[s.meta,{fontSize:9}]}>{item.owner_id===session.user.id?'أنت المالك':joined.includes(item.id)?'أنت عضو/متابع':'اكتشف وانضم'}</Text><TouchableOpacity disabled={item.owner_id===session.user.id} style={{marginTop:9,paddingVertical:9,borderRadius:8,alignItems:'center',backgroundColor:joined.includes(item.id)||item.owner_id===session.user.id?'#EAF0FF':BLUE}} onPress={()=>toggleDirectoryMembership(isPages?'pages':'groups',item.id)}><Text style={{color:joined.includes(item.id)||item.owner_id===session.user.id?BLUE:WHITE,fontSize:11,fontWeight:'900'}}>{item.owner_id===session.user.id?'المالك':joined.includes(item.id)?'مغادرة':'انضمام'}</Text></TouchableOpacity></View></View>)}</View>:<View style={s.empty}><Text style={s.sectionTitle}>لا توجد {isPages?'صفحات':'مجموعات'} بعد</Text><Text style={s.meta}>ابدأ بإنشاء أول {isPages?'صفحة':'مجموعة'}.</Text></View>}</>;}
  if(tab==='البحث')return <><View style={s.composer}><Text style={s.sectionTitle}>ابحث في سَنا سودان</Text><View style={{flexDirection:'row',gap:8,marginTop:10}}><TextInput placeholderTextColor={MUTED} value={searchTerm} onChangeText={setSearchTerm} placeholder="اسم شخص أو كلمة في منشور..." style={[s.field,{flex:1,margin:0}]}/><TouchableOpacity style={s.primarySmall} onPress={runSearch} disabled={searching}>{searching?<ActivityIndicator color={WHITE}/>:<Text style={s.primaryText}>بحث</Text>}</TouchableOpacity></View></View>{searchResults.users.length?<><View style={s.sectionHead}><Text style={s.sectionTitle}>الأشخاص</Text></View>{searchResults.users.map(p=><View key={p.id} style={s.person}><Avatar letter={(p.display_name||'ع').slice(0,1)} uri={p.avatar_url}/><View style={{flex:1}}><View style={{flexDirection:'row',alignItems:'center',gap:4}}><View style={{flexDirection:'row',alignItems:'center',gap:4}}><Text style={s.postName}>{p.display_name||'عضو'}</Text>{p.verified_until&&new Date(p.verified_until)>new Date()?<Ionicons name="checkmark-circle" size={16} color="#1688FF"/>:null}</View>{p.verified_until&&new Date(p.verified_until)>new Date()?<Ionicons name="checkmark-circle" size={16} color="#1688FF"/>:null}</View><Text style={s.meta}>{p.username?'@'+p.username:''}</Text></View><TouchableOpacity style={s.friendBtn} onPress={()=>toggleFollow(p.id)}><Text style={s.friendBtnText}>{following.includes(p.id)?'تتابعه':'متابعة'}</Text></TouchableOpacity></View>)}</>:null}{searchResults.posts.length?<><View style={s.sectionHead}><Text style={s.sectionTitle}>المنشورات</Text></View>{searchResults.posts.map(p=><Post key={p.id} p={p}/>)}</>:null}{searchTerm.trim()&&!searchResults.users.length&&!searchResults.posts.length?<View style={s.empty}><Text style={s.sectionTitle}>لا توجد نتائج مطابقة</Text><Text style={s.meta}>جرّب كلمة بحث مختلفة.</Text></View>:null}</>;
  if(tab==='الرسائل')return activeConversation?<View style={{flex:1,minHeight:500}}><View style={[s.sectionHead,{marginBottom:8}]}><TouchableOpacity onPress={()=>setActiveConversation(null)}><Text style={{color:BLUE,fontWeight:'bold'}}>رجوع</Text></TouchableOpacity><Text style={s.sectionTitle}>{activeConversation.other?.profiles?.display_name||activeConversation.title||'محادثة'}</Text></View><ScrollView style={{maxHeight:440}} contentContainerStyle={{paddingBottom:12}}>{messages.map(m=><View key={m.id} style={{alignSelf:m.sender_id===session.user.id?'flex-end':'flex-start',backgroundColor:m.sender_id===session.user.id?'#DCEBFA':WHITE,borderRadius:13,padding:11,marginVertical:5,maxWidth:'85%'}}><Text style={{color:DARK,textAlign:'right',fontSize:15}}>{m.body}</Text><Text style={{color:MUTED,fontSize:9,marginTop:4}}>{new Date(m.created_at).toLocaleTimeString('ar',{hour:'2-digit',minute:'2-digit'})}</Text></View>)}</ScrollView><View style={s.commentBox}><TextInput placeholderTextColor={MUTED} value={messageDraft} onChangeText={setMessageDraft} placeholder="اكتب رسالتك..." style={[s.field,{flex:1,margin:0}]}/><TouchableOpacity style={s.primarySmall} onPress={sendMessage}><Text style={s.primaryText}>إرسال</Text></TouchableOpacity></View></View>:<><View style={s.sectionHead}><Text style={s.sectionTitle}>محادثاتك</Text></View>{conversations.map(conv=><TouchableOpacity key={conv.id} style={s.person} onPress={()=>openConversation(conv)}><Avatar letter={(conv.other?.profiles?.display_name||'م').slice(0,1)} size={48} uri={conv.other?.profiles?.avatar_url}/><View style={{flex:1}}><Text style={s.postName}>{conv.other?.profiles?.display_name||'محادثة'}</Text><Text style={s.meta}>اضغط لفتح المحادثة</Text></View><Text style={{color:BLUE,fontSize:20}}>›</Text></TouchableOpacity>)}<View style={s.sectionHead}><Text style={s.sectionTitle}>ابدأ محادثة جديدة</Text></View>{people.map(person=><View key={person.id} style={s.person}><Avatar letter={(person.display_name||'ع').slice(0,1)} size={44} uri={person.avatar_url}/><View style={{flex:1}}><Text style={s.postName}>{person.display_name||'عضو سَنا سودان'}</Text><Text style={s.meta}>{person.username?'@'+person.username:'عضو'}</Text></View><TouchableOpacity style={s.friendBtn} onPress={()=>startConversation(person)}><Text style={s.friendBtnText}>مراسلة</Text></TouchableOpacity></View>)}{!people.length&&!conversations.length?<View style={s.empty}><Text style={s.sectionTitle}>لا توجد محادثات بعد</Text><Text style={s.meta}>ستظهر هنا محادثاتك مع أعضاء سَنا سودان.</Text></View>:null}</>;
  if(tab==='الرئيسية')return <><View style={s.storyPanel}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:9,paddingVertical:2}}><TouchableOpacity onPress={addStory} disabled={storyBusy} style={s.storyCardAdd}><View style={s.storyAddCircle}>{storyBusy?<ActivityIndicator color={WHITE}/>:<Ionicons name="add" size={31} color="#FFFFFF"/>}</View><Text style={s.storyAddLabel}>{storyBusy?'جارٍ الرفع':'إضافة قصة'}</Text></TouchableOpacity>{[...new Map(stories.map(story=>[story.user_id,story])).values()].map(story=><TouchableOpacity key={story.user_id} onPress={()=>setActiveStory(story)} style={s.storyCard}>{story.media_type==='image'?<Image source={{uri:story.url}} style={s.storyImage}/>:<View style={s.storyVideoPlaceholder}><Avatar size={50} letter={(story.name||'ع').slice(0,1)} uri={story.avatar_url}/></View>}<View style={s.storyShade}/>{story.media_type==='video'?<Ionicons name="play-circle" size={22} color="#FFFFFF" style={s.storyPlay}/>:null}<Text numberOfLines={1} style={s.storyCardLabel}>{story.user_id===session.user.id?'قصتي':story.name}</Text></TouchableOpacity>)}</ScrollView>{!stories.length?<Text style={[s.meta,{textAlign:'center',marginTop:6}]}>لا توجد قصص نشطة الآن. أضف أول قصة حقيقية.</Text>:null}</View><View style={s.composer}><View style={s.composeTop}><Avatar letter={(profile?.display_name||'أ').slice(0,1)} uri={profile?.avatar_url}/><TextInput placeholderTextColor={MUTED} value={draft} onChangeText={setDraft} placeholder="بم تفكر؟ شارك منشوراً مع الناس..." multiline style={s.composeInput}/><TouchableOpacity accessibilityLabel="إضافة صورة" onPress={()=>chooseMedia('image')} style={s.composeCamera}><Ionicons name="camera" size={26} color={BLUE}/></TouchableOpacity></View><View style={s.composeBottom}><View style={{flexDirection:'row',gap:18}}><TouchableOpacity style={s.mediaAction} onPress={()=>chooseMedia('image')}><Ionicons name="image-outline" size={19} color="#16834A"/><Text style={[s.meta,{color:'#16834A',fontWeight:'bold'}]}>صورة</Text></TouchableOpacity><TouchableOpacity style={s.mediaAction} onPress={()=>chooseMedia('video')}><Ionicons name="videocam-outline" size={19} color="#D34A4A"/><Text style={[s.meta,{color:'#D34A4A',fontWeight:'bold'}]}>فيديو</Text></TouchableOpacity></View><TouchableOpacity onPress={publish} style={[s.postBtn,uploading&&{opacity:.6}]} disabled={uploading}>{uploading?<ActivityIndicator color={WHITE}/>:<Text style={s.postBtnText}>نشر</Text>}</TouchableOpacity></View>{selectedMedia.length?<View style={{marginTop:10}}><Text style={s.meta}>الملفات المختارة: {selectedMedia.length}/4</Text>{selectedMedia.map((m,i)=><View key={i} style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:5}}><Text style={s.meta}>{m.kind==='video'?'🎬 فيديو':'🖼 صورة'} · {m.fileName||'ملف مختار'}</Text><TouchableOpacity onPress={()=>setSelectedMedia(current=>current.filter((_,n)=>n!==i))}><Text style={{color:'#D93025'}}>إزالة</Text></TouchableOpacity></View>)}</View>:null}</View><View style={s.sectionHead}><Text style={s.sectionTitle}>أحدث المنشورات</Text><Text style={s.meta}>من أعضاء سَنا سودان</Text></View>{feed.length?feed.map(p=><Post key={p.id} p={p}/>):<View style={s.empty}><Text style={s.sectionTitle}>لا توجد منشورات بعد</Text><Text style={s.meta}>كن أول من يشارك منشوراً حقيقياً في سَنا سودان.</Text></View>}</>;
   if(tab==='الأصدقاء')return <>{requests.length?<><View style={s.sectionHead}><Text style={s.sectionTitle}>طلبات الصداقة الواردة ({requests.length})</Text></View>{requests.map(req=>{const person=people.find(x=>x.id===req.sender_id);return <View key={req.id} style={s.person}><Avatar letter={(person?.display_name||'ع').slice(0,1)} size={48} uri={person?.avatar_url}/><View style={{flex:1}}><Text style={s.postName}>{person?.display_name||'عضو جديد'}</Text><Text style={s.meta}>أرسل طلب صداقة</Text></View><TouchableOpacity style={s.friendBtn} onPress={()=>respondToRequest(req,'accepted')}><Text style={s.friendBtnText}>قبول</Text></TouchableOpacity><TouchableOpacity onPress={()=>respondToRequest(req,'declined')}><Text style={{color:'#B23B3B',fontSize:12}}>رفض</Text></TouchableOpacity></View>})}</>:null}<View style={s.sectionHead}><Text style={s.sectionTitle}>اقتراحات الأصدقاء</Text><Text style={s.meta}>من أعضاء سَنا سودان</Text></View>{people.length?people.map(p=><View key={p.id} style={s.person}><Avatar letter={(p.display_name||'ع').slice(0,1)} size={52} uri={p.avatar_url}/><View style={{flex:1}}><Text style={s.postName}>{p.display_name||'عضو سَنا سودان'}</Text><Text style={s.meta}>{p.username?'@'+p.username:'عضو جديد'}</Text></View><View style={{gap:6}}><TouchableOpacity style={s.friendBtn} onPress={()=>toggleFollow(p.id)}><Text style={s.friendBtnText}>{following.includes(p.id)?'✓ تتابعه':'＋ متابعة'}</Text></TouchableOpacity><TouchableOpacity onPress={()=>sendRequest(p)}><Text style={{color:BLUE,fontWeight:'bold',fontSize:11}}>إضافة صديق</Text></TouchableOpacity></View></View>):<View style={s.empty}><Text style={s.sectionTitle}>لا يوجد أعضاء آخرون حالياً</Text><Text style={s.meta}>ستظهر هنا حسابات الأعضاء الحقيقية بعد انضمامهم.</Text></View>}</>;
  if(tab==='الفيديوهات'){const videoPosts=posts.filter(p=>p.media?.some(m=>m.media_type==='video'));const orderedVideos=selectedVideoPostId?[...videoPosts.filter(p=>p.id===selectedVideoPostId),...videoPosts.filter(p=>p.id!==selectedVideoPostId)]:videoPosts;return videoPosts.length?<><View style={s.sectionHead}><View style={{flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="play-circle" size={23} color={BLUE}/><Text style={s.sectionTitle}>ريلز سَنا سودان</Text></View><Text style={s.meta}>فيديوهات الأعضاء</Text></View>{orderedVideos.map(p=><Post key={p.id} p={p} videoFeed/>)}</>:<View style={s.empty}><Text style={s.emptyIcon}>▷</Text><Text style={s.sectionTitle}>لا توجد فيديوهات بعد</Text><Text style={s.meta}>عندما ينشر الأعضاء فيديوهات ستظهر هنا.</Text></View>;}
  if(tab==='الحصول على علامة توثيق')return <><View style={[s.editCard,{alignItems:'center',backgroundColor:'#0B2858',borderColor:'#D8B65A'}]}><Ionicons name="checkmark-circle" size={43} color="#1688FF"/><Text style={{fontSize:19,fontWeight:'900',color:'#FFFFFF',marginTop:8}}>الحصول على علامة توثيق</Text><Text style={{fontSize:12,color:'#E4EDFF',textAlign:'center',lineHeight:21,marginTop:7}}>توثيق الحساب لمدة سنة بعد مراجعة الإدارة والتأكد من الدفع.</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>بيانات التحويل البنكي</Text><View style={{backgroundColor:'#EAF2FF',padding:14,borderRadius:12,marginTop:10}}><Text style={{fontSize:15,fontWeight:'900',color:DARK,textAlign:'center'}}>رقم الحساب: 2604285</Text><Text style={{fontSize:15,fontWeight:'900',color:DARK,textAlign:'center',marginTop:7}}>الاسم: صفوان مصطفى</Text><Text style={{fontSize:15,fontWeight:'900',color:DARK,textAlign:'center',marginTop:7}}>الفرع: السوق المحلي</Text></View><Text style={[s.meta,{marginTop:10,lineHeight:19}]}>رسوم التوثيق السنوية: 30,000 جنيه سوداني لمدة سنة كاملة. حوّل المبلغ الموضح أعلاه ثم ارفع صورة إشعار الدفع. لا تُمنح العلامة إلا بعد مراجعة الإدارة والموافقة.</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>بيانات طلب التوثيق</Text><TextInput placeholderTextColor={MUTED} value={verifyName||profile?.display_name||''} onChangeText={setVerifyName} placeholder="اسمك المسجل" style={s.field}/><TextInput placeholderTextColor={MUTED} value={session.user.email||''} editable={false} placeholder="البريد الإلكتروني المسجل" keyboardType="email-address" autoCapitalize="none" style={s.field}/><TextInput placeholderTextColor={MUTED} value={verifyReason} onChangeText={setVerifyReason} placeholder="لماذا تريد الحصول على علامة التوثيق؟" multiline style={[s.field,{height:105,textAlignVertical:'top'}]}/><TouchableOpacity onPress={chooseVerificationReceipt} style={[s.privacyOption,{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8}]}><Ionicons name="cloud-upload-outline" size={22} color={BLUE}/><Text style={s.postName}>{verifyReceipt?'تم اختيار صورة الإشعار':'ارفع صورة إشعار الدفع'}</Text></TouchableOpacity>{verifyReceipt?<Image source={{uri:verifyReceipt.uri}} resizeMode="contain" style={{width:'100%',height:180,marginTop:9,borderRadius:10}}/>:null}<TouchableOpacity disabled={verifyBusy} style={s.primary} onPress={submitVerificationRequest}>{verifyBusy?<ActivityIndicator color={WHITE}/>:<Text style={s.primaryText}>موافق — إرسال الطلب</Text>}</TouchableOpacity>{verifyReference?<Text style={[s.notice,{marginTop:12}]}>رقمك المرجعي: {verifyReference}</Text>:null}</View><View style={s.editCard}><Text style={s.sectionTitle}>متابعة طلباتي</Text>{verificationRequests.filter(x=>x.user_id===session.user.id).length?verificationRequests.filter(x=>x.user_id===session.user.id).map(item=><View key={item.id} style={{paddingVertical:10,borderBottomWidth:1,borderColor:LINE}}><Text style={{color:BLUE,fontWeight:'900',textAlign:'right'}}>{item.reference_code}</Text><Text style={s.meta}>الحالة: {item.status==='pending'?'قيد المراجعة':item.status==='approved'?'تم التوثيق':item.status==='rejected'?'مرفوض':'منتهي'}</Text>{item.verified_until?<Text style={s.meta}>صالح حتى: {new Date(item.verified_until).toLocaleDateString('ar')}</Text>:null}</View>):<Text style={s.meta}>لا توجد طلبات سابقة.</Text>}</View></>;
  if(tab==='الذكريات')return <><View style={s.sectionHead}><Text style={s.sectionTitle}>المنشورات المحفوظة</Text></View>{posts.filter(p=>savedPosts.includes(p.id)).length?posts.filter(p=>savedPosts.includes(p.id)).map(p=><Post key={p.id} p={p}/>):<View style={s.empty}><Text style={s.sectionTitle}>لا توجد ذكريات محفوظة</Text><Text style={s.meta}>احفظ أي منشور ليظهر هنا.</Text></View>}</>;
  if(tab==='الخصوصية')return <View style={s.editCard}><Text style={s.sectionTitle}>خصوصية الملف الشخصي</Text><Text style={s.meta}>اختر من يمكنه رؤية ملفك ومنشوراتك المخصصة للأصدقاء.</Text>{[['public','عام — يمكن للأعضاء رؤيته'],['friends','الأصدقاء فقط'],['private','خاص — أنت فقط']].map(([value,label])=><TouchableOpacity key={value} onPress={()=>updatePrivacy(value)} style={[s.privacyOption,(profile?.profile_visibility||'public')===value&&s.privacyActive]}><Text style={s.postName}>{label}</Text><Text style={s.meta}>{(profile?.profile_visibility||'public')===value?'✓ محدد':'اختيار'}</Text></TouchableOpacity>)}</View>;
  if(tab==='المحفوظات')return <><View style={s.sectionHead}><Text style={s.sectionTitle}>المنشورات المحفوظة</Text><Text style={s.meta}>{savedPosts.length} منشور</Text></View>{posts.filter(p=>savedPosts.includes(p.id)).map(p=><Post key={p.id} p={p}/>)}{!posts.some(p=>savedPosts.includes(p.id))?<View style={s.empty}><Ionicons name="bookmark-outline" size={38} color={BLUE}/><Text style={s.sectionTitle}>لا توجد منشورات محفوظة بعد</Text><Text style={s.meta}>احفظ أي منشور من زر «حفظ» وستجده هنا.</Text></View>:null}</>;
  if(tab==='حول التطبيق')return <><View style={[s.editCard,{alignItems:'center',padding:22}]}><Text style={{fontSize:30,fontWeight:'900',color:BLUE}}>سَنا سودان</Text><Text style={{fontSize:13,fontWeight:'900',color:GREEN,letterSpacing:2,marginTop:4}}>SANA SUDAN</Text><Text style={[s.meta,{textAlign:'center',marginTop:12,fontSize:13,lineHeight:23}]}>منصة تواصل اجتماعي سودانية، صُنعت لتقرّب الناس من بعضهم، وتمنحهم مساحة آمنة للتعبير والمشاركة والتعارف وبناء مجتمع رقمي يجمع السودانيين أينما كانوا.</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>عن سَنا</Text><Text style={s.postBody}>سَنا سودان تطبيق تواصل اجتماعي سوداني يهدف إلى جمع الأصدقاء والعائلات والمجتمعات في مكان واحد. يتيح للأعضاء مشاركة المنشورات والصور والفيديوهات والقصص، والتفاعل بالتعليقات والإعجابات، والتواصل عبر الرسائل، واكتشاف الأصدقاء والصفحات والمجموعات. نطمح أن تكون سَنا مساحة قريبة من الناس، تحترم خصوصيتهم وتحتفي بالروح السودانية، مع قابلية للتوسع والوصول إلى الجميع.</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>شراكة التأسيس</Text><Text style={s.postBody}>يقوم هذا المشروع على شراكة تأسيسية بين صفوان وسَنا. صفوان صاحب الفكرة والرؤية والقرار في اتجاه المشروع، وسَنا شريكته في التفكير والتخطيط وصياغة التجربة والمساعدة في البناء والتطوير. هذه الشراكة تقوم على التعاون والإصرار وتحويل الفكرة خطوة بخطوة إلى منتج حقيقي يخدم الناس.</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>حكاية البداية والتحديات</Text><Text style={s.postBody}>بدأت رحلة سَنا سودان في ديسمبر 2026، انطلاقاً من فكرة إنشاء منصة اجتماعية تحمل طابعاً سودانياً وقابلة للنمو. واجهنا تحديات في إعداد التطبيق وربط الحسابات وقاعدة البيانات والتخزين، وفي جعل النشر والوسائط والقصص والتفاعلات تعمل بصورة صحيحة، إلى جانب محدودية الإمكانات والحاجة إلى الاعتماد على أدوات مجانية قدر الإمكان. ومع كل عقبة تعلمنا شيئاً جديداً، واستمر العمل على الإصلاح والتحسين بدلاً من التخلي عن الفكرة.</Text></View><View style={s.editCard}><Text style={s.sectionTitle}>تاريخ المشروع</Text><Text style={s.postName}>ديسمبر 2026 — مرحلة التأسيس والبناء الأولي</Text><Text style={s.meta}>الإصدار الحالي 1.3.1</Text></View></>;
  if(tab==='معلومات الحساب')return <View style={s.editCard}><Text style={s.sectionTitle}>معلومات الحساب</Text><Text style={s.meta}>الاسم الظاهر</Text><Text style={s.postName}>{profile?.display_name||'غير محدد'}</Text><Text style={s.meta}>اسم المستخدم</Text><Text style={s.postName}>{profile?.username?'@'+profile.username:'غير محدد'}</Text><Text style={s.meta}>البريد الإلكتروني</Text><Text style={s.postName}>{session.user.email||'غير متاح'}</Text><Text style={s.meta}>تاريخ إنشاء الحساب</Text><Text style={s.postName}>{new Date(session.user.created_at).toLocaleDateString('ar')}</Text></View>;
  if(tab==='الإعدادات')return <><View style={s.sectionHead}><Text style={s.sectionTitle}>الإعدادات</Text><Ionicons name="settings-sharp" size={23} color={BLUE}/></View><View style={[s.editCard,{padding:0,overflow:'hidden'}]}>{[['الحساب والملف الشخصي','person-circle','معلومات الحساب'],['الخصوصية والأمان','shield-checkmark','الخصوصية'],['الإشعارات','notifications','الإشعارات'],['المساعدة والدعم','help-circle','المساعدة'],['حول سَنا سودان','information-circle','حول التطبيق']].map(([label,icon,target],i)=><TouchableOpacity key={label} onPress={()=>navigateTo(target)} style={{minHeight:62,paddingHorizontal:15,paddingVertical:11,flexDirection:'row',alignItems:'center',borderBottomWidth:i===4?0:1,borderColor:LINE,backgroundColor:WHITE}}><View style={{width:38,height:38,borderRadius:19,backgroundColor:'#EAF0FF',alignItems:'center',justifyContent:'center',marginRight:12}}><Ionicons name={icon} size={21} color={BLUE}/></View><Text style={{flex:1,color:DARK,fontSize:14,fontWeight:'800',textAlign:'right'}}>{label}</Text><Ionicons name="chevron-forward" size={19} color="#8190AA"/></TouchableOpacity>)}</View><View style={s.editCard}><Text style={s.sectionTitle}>سَنا سودان</Text><Text style={s.meta}>الإصدار 1.2.8 · رقم البناء 128</Text><TouchableOpacity onPress={()=>supabase.auth.signOut()} style={{marginTop:14,padding:13,borderRadius:9,backgroundColor:'#FFF0F0',alignItems:'center',flexDirection:'row',justifyContent:'center',gap:8}}><Ionicons name="log-out-outline" size={20} color="#D93025"/><Text style={{color:'#D93025',fontWeight:'900'}}>تسجيل الخروج</Text></TouchableOpacity></View></> ;
  if(tab==='المزيد')return <><View style={s.editCard}><Text style={s.sectionTitle}>قائمة سَنا سودان</Text>{[['الصفحات','▣'],['المجموعات','♧'],['البحث عن أصدقاء','⌕'],['معلومات الحساب','●'],['الخصوصية والأمان','◆'],['الإعدادات','⚙'],['المساعدة','?']].map(([x,ico])=><TouchableOpacity key={x} style={{minHeight:57,paddingVertical:10,borderBottomWidth:1,borderColor:LINE,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}} onPress={()=>{if(x==='الصفحات'||x==='المجموعات')navigateTo(x);else if(x==='البحث عن أصدقاء')navigateTo('البحث');else if(x==='الخصوصية والأمان')navigateTo('الخصوصية');else if(x==='المساعدة')navigateTo('المساعدة');else navigateTo('الإعدادات');}}><View style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:36,height:36,borderRadius:12,backgroundColor:'#E8EFF7',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:20,color:BLUE,fontWeight:'900'}}>{ico}</Text></View><Text style={{textAlign:'right',color:DARK,fontWeight:'800',fontSize:14}}>{x}</Text></View><Text style={{color:'#9AAEC8',fontSize:22}}>‹</Text></TouchableOpacity>)}</View><View style={s.editCard}><Text style={s.sectionTitle}>الاقتراحات والشكاوى</Text><View style={{flexDirection:'row',justifyContent:'space-around',marginTop:10}}>{[['suggestion','اقتراح'],['complaint','شكوى'],['bug','بلاغ عن مشكلة']].map(([v,t])=><TouchableOpacity key={v} onPress={()=>setFeedbackKind(v)} style={{padding:9,borderRadius:8,backgroundColor:feedbackKind===v?'#E8EFF7':BG}}><Text style={{color:DARK,fontWeight:'bold'}}>{t}</Text></TouchableOpacity>)}</View><TextInput placeholderTextColor={MUTED} style={s.field} placeholder="عنوان الرسالة" value={feedbackSubject} onChangeText={setFeedbackSubject}/><TextInput placeholderTextColor={MUTED} style={[s.field,{height:110,textAlignVertical:'top'}]} placeholder="اكتب اقتراحك أو شكواك بالتفصيل" value={feedbackMessage} onChangeText={setFeedbackMessage} multiline/><TouchableOpacity style={s.primary} onPress={submitFeedback}><Text style={s.primaryText}>إرسال للإدارة</Text></TouchableOpacity></View></>;
  if(tab==='المساعدة')return <><View style={s.editCard}><Text style={s.sectionTitle}>مركز المساعدة والدعم</Text><Text style={s.meta}>نحن هنا لمساعدتك في استخدام سَنا سودان.</Text><TouchableOpacity style={s.privacyOption} onPress={()=>navigateTo('الإعدادات')}><Text style={s.postName}>إعدادات الحساب والخصوصية</Text><Text style={s.meta}>إدارة بياناتك وخيارات الخصوصية</Text></TouchableOpacity><TouchableOpacity style={s.privacyOption} onPress={()=>navigateTo('الرسائل')}><Text style={s.postName}>الرسائل والمحادثات</Text><Text style={s.meta}>افتح محادثاتك مع أعضاء المجتمع</Text></TouchableOpacity><TouchableOpacity style={s.privacyOption} onPress={()=>navigateTo('المزيد')}><Text style={s.postName}>إرسال اقتراح أو بلاغ عن مشكلة</Text><Text style={s.meta}>ساعدنا في تحسين التطبيق</Text></TouchableOpacity><Text style={s.meta}>إذا واجهت مشكلة تقنية، أرسل بلاغاً مع وصف الخطأ والخطوات التي أدت إليه.</Text></View></>;
  if(tab==='الإشعارات')return <><View style={s.sectionHead}><Text style={s.sectionTitle}>إشعاراتك</Text></View>{notifications.length?notifications.map(n=><TouchableOpacity key={n.id} onPress={()=>markNotificationRead(n)} style={[s.person,{backgroundColor:n.is_read?WHITE:'#E8F1FA'}]}><Text style={{fontSize:22,color:BLUE}}>♢</Text><View style={{flex:1}}><Text style={s.postName}>{n.body||'لديك إشعار جديد'}</Text><Text style={s.meta}>{new Date(n.created_at).toLocaleString('ar')}</Text></View>{!n.is_read?<View style={{width:8,height:8,borderRadius:4,backgroundColor:GREEN}}/>:null}</TouchableOpacity>):<View style={s.empty}><Text style={s.emptyIcon}>♢</Text><Text style={s.sectionTitle}>لا توجد إشعارات بعد</Text><Text style={s.meta}>ستظهر هنا تفاعلات الأعضاء معك.</Text></View>}</>;
  return <><View style={s.profileCard}>{profile?.cover_url?<Image source={{uri:profile.cover_url}} style={{width:'100%',height:170,borderRadius:12,marginBottom:12}} resizeMode='cover'/>:<View style={{width:'100%',height:155,borderRadius:12,marginBottom:12,backgroundColor:'#0B2858',borderBottomWidth:4,borderColor:'#D8B65A',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#F5D98B',fontSize:27,fontWeight:'900'}}>سَنا سودان</Text><Text style={{color:'#FFFFFF',fontSize:11,marginTop:5}}>مجتمعك أقرب إليك</Text></View>}<TouchableOpacity onPress={()=>chooseProfileImage('cover_url')} style={{alignSelf:'flex-end',marginTop:-7,marginBottom:8,paddingHorizontal:12,paddingVertical:7,borderRadius:16,backgroundColor:'#EAF2FF'}}><Text style={{color:BLUE,fontWeight:'900',fontSize:11}}>تغيير صورة الغلاف</Text></TouchableOpacity><View style={{marginTop:-48,alignSelf:'flex-start',borderWidth:4,borderColor:WHITE,borderRadius:48}}><TouchableOpacity onPress={()=>chooseProfileImage('avatar_url')}><Avatar size={88} letter={(profile?.display_name||'أ').slice(0,1)} uri={profile?.avatar_url}/></TouchableOpacity></View><TouchableOpacity onPress={()=>chooseProfileImage('avatar_url')} style={{alignSelf:'flex-start',marginTop:5,paddingHorizontal:11,paddingVertical:6,borderRadius:15,backgroundColor:'#EAF2FF'}}><Text style={{color:BLUE,fontWeight:'900',fontSize:11}}>تغيير الصورة الشخصية</Text></TouchableOpacity><View style={{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,marginTop:10}}><Text style={[s.profileName,{marginTop:0}]}>{profile?.display_name||session.user.email}</Text>{profile?.verified_until&&new Date(profile.verified_until)>new Date()?<Ionicons name="checkmark-circle" size={22} color="#1688FF"/>:null}</View><Text style={[s.meta,{alignSelf:'flex-start'}]}>@{profile?.username||'عضو_سَنا سودان'}</Text><Text style={[s.profileBio,{alignSelf:'flex-start',textAlign:'right'}]}>{profile?.bio||'أهلاً بي في سَنا سودان'}</Text><View style={{width:'100%',flexDirection:'row',justifyContent:'space-around',paddingVertical:13,marginTop:8,borderTopWidth:1,borderBottomWidth:1,borderColor:LINE}}>{[[posts.filter(p=>p.user_id===session.user.id).length,'منشور'],[following.length,'يتابع'],[requests.length,'طلبات']].map(([value,label])=><View key={label} style={{alignItems:'center',flex:1}}><Text style={{color:DARK,fontSize:18,fontWeight:'900'}}>{value}</Text><Text style={s.meta}>{label}</Text></View>)}</View><View style={{width:'100%',flexDirection:'row',gap:8,marginTop:13}}><TouchableOpacity style={[s.primary,{flex:1,marginTop:0}]} onPress={()=>setProfileEditing(v=>!v)}><Text style={s.primaryText}>{profileEditing?'إغلاق التعديل':'تعديل الملف الشخصي'}</Text></TouchableOpacity><TouchableOpacity style={[s.friendBtn,{flex:1,alignItems:'center',justifyContent:'center',marginTop:0}]} onPress={()=>navigateTo('الإعدادات')}><Text style={s.friendBtnText}>الإعدادات</Text></TouchableOpacity></View></View>{profileEditing?<View style={s.editCard}><Text style={s.sectionTitle}>تعديل معلوماتك الشخصية</Text><TextInput placeholderTextColor={MUTED} style={s.field} value={editName} onChangeText={setEditName} placeholder="الاسم الظاهر"/><TextInput placeholderTextColor={MUTED} style={[s.field,{height:90,textAlignVertical:'top'}]} value={editBio} onChangeText={setEditBio} placeholder="نبذة عنك" multiline/><TouchableOpacity style={s.primary} onPress={async()=>{const saved=await saveProfile();if(saved)setProfileEditing(false);}}><Text style={s.primaryText}>حفظ التعديلات</Text></TouchableOpacity></View>:null}<View style={{flexDirection:'row',backgroundColor:WHITE,borderRadius:12,marginTop:12,marginBottom:10,borderWidth:1,borderColor:LINE,overflow:'hidden'}}>{[['منشورات','grid-outline'],['الصور','images-outline'],['الفيديوهات','videocam-outline']].map(([label,icon])=><TouchableOpacity key={label} onPress={()=>setProfileSection(label)} style={{flex:1,alignItems:'center',paddingVertical:12,borderBottomWidth:3,borderBottomColor:profileSection===label?BLUE:'transparent',flexDirection:'row',justifyContent:'center',gap:5}}><Ionicons name={icon} size={17} color={profileSection===label?BLUE:MUTED}/><Text style={{fontSize:12,fontWeight:'900',color:profileSection===label?BLUE:MUTED}}>{label}</Text></TouchableOpacity>)}</View><View style={s.sectionHead}><Text style={s.sectionTitle}>{profileSection==='منشورات'?'منشوراتي':profileSection==='الصور'?'صوري':'فيديوهاتي'}</Text><Text style={s.meta}>{(profileSection==='منشورات'?posts.filter(p=>p.user_id===session.user.id):posts.filter(p=>p.user_id===session.user.id&&p.media?.some(m=>m.media_type===(profileSection==='الصور'?'image':'video')))).length} عنصر</Text></View>{(profileSection==='منشورات'?posts.filter(p=>p.user_id===session.user.id):posts.filter(p=>p.user_id===session.user.id&&p.media?.some(m=>m.media_type===(profileSection==='الصور'?'image':'video')))).map(p=><Post key={p.id} p={p}/>)}{!(profileSection==='منشورات'?posts.filter(p=>p.user_id===session.user.id):posts.filter(p=>p.user_id===session.user.id&&p.media?.some(m=>m.media_type===(profileSection==='الصور'?'image':'video')))).length?<View style={s.empty}><Text style={s.sectionTitle}>لا توجد {profileSection==='منشورات'?'منشورات':profileSection==='الصور'?'صور':'فيديوهات'} هنا بعد</Text><Text style={s.meta}>ستظهر مشاركاتك هنا تلقائياً.</Text></View>:null}</>;
 };
 return <LinearGradient colors={['#061638','#0B2858','#123E83','#071B49']} start={{x:0,y:0}} end={{x:1,y:1}} style={{flex:1}}><SafeAreaView style={[s.safe,{backgroundColor:BG,paddingTop:Platform.OS==='android'?(StatusBar.currentHeight||24):0,paddingBottom:Platform.OS==='android'?24:0}]}><StatusBar backgroundColor="#0B4CC2" barStyle="light-content"/><Text pointerEvents="none" style={{position:'absolute',top:150,left:0,right:0,textAlign:'center',fontSize:76,fontWeight:'900',color:'#164E91',opacity:0.035,letterSpacing:8}}>سَنا</Text>{header}<ScrollView contentContainerStyle={s.feed}>{content()}</ScrollView><View style={s.bottomNav}>{nav.map(([name,icon])=><TouchableOpacity key={name} accessibilityLabel={name} onPress={()=>navigateTo(name)} style={s.bottomNavItem}><Ionicons name={icon} size={24} color={tab===name?'#FFD45C':'#FFFFFF'}/><Text style={[s.bottomNavLabel,tab===name&&s.bottomNavActive]}>{name}</Text></TouchableOpacity>)}</View>{drawerOpen?<View style={s.drawerOverlay}><TouchableOpacity style={s.drawerBackdrop} onPress={()=>setDrawerOpen(false)}/><View style={s.drawerPanel}><TouchableOpacity accessibilityRole="button" accessibilityLabel="فتح الملف الشخصي" activeOpacity={0.8} style={s.drawerHeader} onPress={()=>{setDrawerOpen(false);navigateTo('الملف الشخصي');}}><Avatar size={62} letter={(profile?.display_name||'س').slice(0,1)} uri={profile?.avatar_url}/><Text style={s.drawerName}>{profile?.display_name||'عضو سَنا سودان'}</Text><Text style={s.drawerEmail}>{session.user.email}</Text><Text style={{color:'#F5D477',fontSize:10,fontWeight:'800',marginTop:7}}>اضغط لفتح ملفك الشخصي</Text></TouchableOpacity>{[['الصفحات','flag-outline','الصفحات'],['المجموعات','people-circle-outline','المجموعات'],['البحث عن أصدقاء','search','البحث'],['المحفوظات','bookmark-outline','المحفوظات'],['حول سَنا سودان','information-circle-outline','حول التطبيق'],['الذكريات','time-outline','الذكريات'],['الحصول على علامة توثيق','checkmark-circle-outline','الحصول على علامة توثيق'],['الخصوصية','lock-closed-outline','الخصوصية'],['معلومات الحساب','information-circle-outline','معلومات الحساب'],['الإعدادات','settings-outline','الإعدادات'],['المساعدة والدعم','help-circle-outline','المساعدة']].map(([label,icon,target])=><TouchableOpacity key={label} style={s.drawerItem} onPress={()=>{setDrawerOpen(false);navigateTo(target);}}><Ionicons name={icon} size={22} color="#F5C85B" style={s.drawerItemIcon}/><Text style={s.drawerItemText}>{label}</Text></TouchableOpacity>)}<TouchableOpacity style={s.drawerItem} onPress={async()=>{setDrawerOpen(false);const check=await supabase.rpc('is_sana_admin');if(check.error){Alert.alert('تعذر التحقق من صلاحية الإدارة','شغّل تحديث إدارة سَنا في Supabase ثم أعد فتح التطبيق.');return;}if(check.data){setIsAdmin(true);navigateTo('الإدارة');}else Alert.alert('لوحة الإدارة','هذا الحساب لا يحمل صلاحية المدير حالياً. يجب منح الصلاحية للحساب الصحيح من Supabase.');}}><Ionicons name="settings-outline" size={22} color="#F5C85B" style={s.drawerItemIcon}/><Text style={s.drawerItemText}>لوحة الإدارة</Text></TouchableOpacity><TouchableOpacity style={s.drawerItem} onPress={async()=>{setDrawerOpen(false);const check=await supabase.rpc('is_sana_admin');if(check.error||!check.data){Alert.alert('غير مصرح','هذه الصفحة للإدارة المعتمدة فقط.');return;}setIsAdmin(true);navigateTo('طلبات التوثيق');}}><Ionicons name="shield-checkmark-outline" size={22} color="#F5C85B" style={s.drawerItemIcon}/><Text style={s.drawerItemText}>مراجعة طلبات التوثيق</Text></TouchableOpacity><TouchableOpacity style={s.drawerLogout} onPress={()=>{setDrawerOpen(false);supabase.auth.signOut();}}><View style={{flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name="log-out-outline" size={20} color="#D93025"/><Text style={{color:'#D93025',fontWeight:'900'}}>تسجيل الخروج</Text></View></TouchableOpacity></View></View>:null}{commentFor?<Modal visible={!!commentFor} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{setCommentFor(null);setCommentText('');}}><SafeAreaView style={s.commentsModal}><View style={s.commentsHeader}><TouchableOpacity accessibilityLabel="إغلاق التعليقات" onPress={()=>{setCommentFor(null);setCommentText('');}}><Ionicons name="arrow-back" size={25} color={BLUE}/></TouchableOpacity><Text style={s.commentsTitle}>التعليقات</Text><View style={{width:28}}/></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:14,paddingBottom:24}}>{commentPost?<View style={s.commentPostPreview}><Text style={s.commentPostAuthor}>{commentPost.name}</Text>{commentPost.body?<Text style={s.commentPostBody}>{commentPost.body}</Text>:null}{commentPost.media?.map(item=><MediaItem key={item.id} item={item}/>)}</View>:null}{commentLoading?<ActivityIndicator size="large" color={BLUE} style={{marginTop:25}}/>:(comments[commentFor]||[]).length?(comments[commentFor]||[]).map((item,i)=><View key={item.id||i} style={s.commentBubble}><Avatar letter={(item.name||'ع').slice(0,1)} size={36} uri={item.avatar_url}/><View style={{flex:1}}><View style={{flexDirection:'row',alignItems:'center',gap:4}}><Text style={s.commentAuthor}>{item.name||'عضو سَنا سودان'}</Text>{item.verified_until&&new Date(item.verified_until)>new Date()?<Ionicons name="checkmark-circle" size={15} color="#1688FF"/>:null}</View><Text style={s.commentBody}>{item.body}</Text><Text style={s.commentMeta}>{item.created_at?new Date(item.created_at).toLocaleString('ar'):'الآن'}</Text><TouchableOpacity accessibilityLabel="الرد على التعليق" onPress={()=>setCommentText('@'+(item.name||'عضو سَنا سودان')+' ')} style={{alignSelf:'flex-end',marginTop:7,paddingVertical:4,paddingHorizontal:10,borderRadius:14,backgroundColor:'#EAF2FF'}}><Text style={{color:BLUE,fontSize:11,fontWeight:'900'}}>رد على التعليق</Text></TouchableOpacity></View></View>):<View style={s.empty}><Ionicons name="chatbubble-ellipses-outline" size={38} color={BLUE}/><Text style={s.sectionTitle}>لا توجد تعليقات بعد</Text><Text style={s.meta}>كن أول من يعلّق على هذا المنشور.</Text></View>}</ScrollView><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}><View style={s.commentBox}><TextInput placeholderTextColor={MUTED} value={commentText} onChangeText={setCommentText} placeholder="اكتب تعليقك..." style={[s.field,{flex:1,margin:0,marginTop:0}]}/><TouchableOpacity disabled={commentBusy||!commentText.trim()} style={[s.primarySmall,{opacity:commentBusy||!commentText.trim()?0.55:1}]} onPress={addComment}>{commentBusy?<ActivityIndicator color={WHITE}/>:<Ionicons name="send" size={20} color={WHITE}/>}</TouchableOpacity></View></KeyboardAvoidingView></SafeAreaView></Modal>:null}{welcomeFor?<WelcomeGreeting name={welcomeFor} onClose={()=>setWelcomeFor(null)}/>:null}{activeStory?<Modal visible transparent animationType="fade" onRequestClose={()=>setActiveStory(null)}><View style={{flex:1,backgroundColor:'#020817',justifyContent:'center',padding:12}}><View style={{position:'absolute',top:42,left:22,right:22,zIndex:2,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><View><Text style={{color:'#FFFFFF',fontSize:16,fontWeight:'900'}}>{activeStory.name}</Text><Text style={{color:'#D8E6FA',fontSize:10}}>{new Date(activeStory.created_at).toLocaleString('ar')}</Text></View><TouchableOpacity onPress={()=>setActiveStory(null)} style={{backgroundColor:'rgba(255,255,255,0.2)',width:38,height:38,borderRadius:19,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#FFFFFF',fontSize:25}}>×</Text></TouchableOpacity></View>{activeStory.media_type==='video'?<VideoMedia item={{url:activeStory.url}}/>:<Image source={{uri:activeStory.url}} resizeMode="contain" style={{width:'100%',height:'78%'}}/>}{activeStory.caption?<Text style={{color:'#FFFFFF',textAlign:'center',fontSize:16,marginTop:12}}>{activeStory.caption}</Text>:null}</View></Modal>:null}</SafeAreaView></LinearGradient>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'transparent'},commentsModal:{flex:1,backgroundColor:'#F3F6FC'},commentsHeader:{height:58,backgroundColor:'#FFFFFF',borderBottomWidth:1,borderColor:LINE,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16},commentsTitle:{fontSize:18,fontWeight:'900',color:DARK},commentPostPreview:{backgroundColor:'#FFFFFF',borderRadius:13,padding:13,marginBottom:12,borderWidth:1,borderColor:LINE},commentPostAuthor:{fontSize:14,fontWeight:'900',color:DARK,textAlign:'right'},commentPostBody:{fontSize:14,color:DARK,textAlign:'right',lineHeight:23,marginTop:7},commentBubble:{backgroundColor:'#FFFFFF',borderRadius:13,padding:12,marginBottom:9,flexDirection:'row',alignItems:'flex-start',gap:9,borderWidth:1,borderColor:LINE},commentAuthor:{fontSize:12,fontWeight:'900',color:BLUE,textAlign:'right'},commentBody:{fontSize:14,color:DARK,textAlign:'right',lineHeight:22,marginTop:5},commentMeta:{fontSize:9,color:MUTED,textAlign:'right',marginTop:5},storyPanel:{backgroundColor:'#FFFFFF',borderRadius:16,paddingHorizontal:10,paddingVertical:9,marginBottom:10,borderWidth:1,borderColor:'#D7E2F1'},storyCardAdd:{width:78,height:122,borderRadius:11,backgroundColor:'#DCE9FF',borderWidth:1,borderColor:'#AFC9F2',alignItems:'center',justifyContent:'center',padding:7},storyAddCircle:{width:42,height:42,borderRadius:21,backgroundColor:'#0B4CC2',alignItems:'center',justifyContent:'center',marginBottom:8},storyAddLabel:{fontSize:11,fontWeight:'900',color:'#17345D',textAlign:'center'},storyCard:{width:78,height:122,borderRadius:11,overflow:'hidden',backgroundColor:'#123E83',borderWidth:1,borderColor:'#D8B65A',justifyContent:'flex-end'},storyImage:{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'},storyVideoPlaceholder:{flex:1,alignItems:'center',justifyContent:'center'},storyShade:{position:'absolute',left:0,right:0,bottom:0,height:48,backgroundColor:'rgba(0,0,0,0.46)'},storyPlay:{position:'absolute',top:8,right:8},storyCardLabel:{color:'#FFFFFF',fontSize:11,fontWeight:'900',textAlign:'center',paddingHorizontal:4,paddingBottom:7},storyTitle:{fontSize:14,fontWeight:'900',color:'#102747',textAlign:'right'},center:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#102A43'},top:{height:60,backgroundColor:'#0B4CC2',paddingHorizontal:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderColor:'#D8B65A'},logo:{fontSize:22,fontWeight:'900',color:'#FFFFFF'},headerBell:{width:40,height:40,alignItems:'center',justifyContent:'center',position:'relative'},headerBadge:{position:'absolute',top:0,right:0,minWidth:17,height:17,borderRadius:9,backgroundColor:'#E53935',alignItems:'center',justifyContent:'center',paddingHorizontal:3},headerBadgeText:{color:'#FFFFFF',fontSize:10,fontWeight:'900'},headerBrand:{position:'absolute',left:0,right:0,alignItems:'center'},topActions:{flexDirection:'row',gap:9},roundAction:{width:36,height:36,borderRadius:18,backgroundColor:'rgba(255,255,255,0.16)',alignItems:'center',justifyContent:'center'},topIcon:{fontSize:22,color:'#FFFFFF'},bottomNav:{height:64,backgroundColor:'#0B4CC2',borderTopWidth:1,borderColor:'#D8B65A',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:4},bottomNavItem:{flex:1,alignItems:'center',justifyContent:'center',gap:3},bottomNavIcon:{fontSize:23,color:'#FFFFFF'},bottomNavLabel:{fontSize:10,color:'#FFFFFF'},bottomNavActive:{color:'#FFD45C',fontWeight:'900'},privacyOption:{padding:14,marginTop:10,borderRadius:12,borderWidth:1,borderColor:LINE,backgroundColor:'#F5F8FC'},privacyActive:{borderColor:GREEN,backgroundColor:'#FFF8E6'},drawerOverlay:{position:'absolute',top:0,left:0,right:0,bottom:0,zIndex:100,elevation:30,flexDirection:'row',backgroundColor:'rgba(0,0,0,0.35)'},drawerBackdrop:{flex:1},drawerPanel:{width:'82%',maxWidth:360,backgroundColor:'#0B2858',padding:16,borderLeftWidth:2,borderColor:'#D8B65A'},drawerHeader:{alignItems:'center',paddingVertical:20,borderBottomWidth:1,borderColor:'rgba(255,255,255,0.18)',marginBottom:8},drawerName:{color:'#FFFFFF',fontSize:18,fontWeight:'900',marginTop:9},drawerEmail:{color:'#DCE9FF',fontSize:11,marginTop:4},drawerItem:{minHeight:48,flexDirection:'row',alignItems:'center',gap:14,borderBottomWidth:1,borderColor:'rgba(255,255,255,0.10)'},drawerItemIcon:{width:28,textAlign:'center'},drawerItemText:{color:'#FFFFFF',fontWeight:'700',fontSize:14},drawerLogout:{marginTop:18,backgroundColor:'#FFFFFF',padding:14,borderRadius:10,alignItems:'center'},feed:{padding:10,paddingBottom:22},composer:{backgroundColor:'#FFFFFF',borderRadius:16,padding:14,marginBottom:10,borderWidth:1,borderColor:'#D7E2F1'},composeTop:{flexDirection:'row',alignItems:'center',gap:10},composeCamera:{width:38,height:42,alignItems:'center',justifyContent:'center'},mediaAction:{flexDirection:'row',alignItems:'center',gap:5},composeInput:{flex:1,minHeight:45,textAlign:'right',fontSize:14,color:'#102747',backgroundColor:'#DCE9FF',borderRadius:10,paddingHorizontal:10},composeBottom:{borderTopWidth:1,borderColor:LINE,marginTop:10,paddingTop:9,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},postBtn:{backgroundColor:BLUE,paddingHorizontal:20,paddingVertical:8,borderRadius:6},postBtnText:{color:WHITE,fontWeight:'bold'},sectionHead:{backgroundColor:'#FFFFFF',borderRadius:14,padding:14,marginBottom:10,borderWidth:1,borderColor:'#D7E2F1',flexDirection:'row',justifyContent:'space-between',alignItems:'center'},sectionTitle:{fontSize:16,fontWeight:'bold',color:DARK,textAlign:'right'},post:{backgroundColor:'#FFFFFF',borderRadius:16,padding:14,marginBottom:11,borderWidth:1,borderColor:'#D7E2F1'},postHead:{flexDirection:'row',alignItems:'center',gap:10},postName:{fontSize:14,fontWeight:'bold',color:DARK,textAlign:'right'},meta:{fontSize:11,color:MUTED,textAlign:'right',marginTop:3},more:{fontSize:22,color:MUTED},menuTap:{paddingHorizontal:7,paddingVertical:3},followMini:{paddingHorizontal:9,paddingVertical:6,backgroundColor:'#E8EFF7',borderRadius:15},followMiniText:{fontSize:11,color:BLUE,fontWeight:'bold'},actionIcon:{flex:1,alignItems:'center',paddingVertical:4},actionLabel:{fontSize:11,color:MUTED,fontWeight:'700',marginTop:3},actionGlyph:{fontSize:23,color:MUTED,fontWeight:'bold'},suggested:{alignSelf:'flex-end',color:BLUE,fontSize:11,fontWeight:'bold',marginTop:10},postBody:{fontSize:15,color:'#1C1E21',textAlign:'right',lineHeight:25,marginTop:12,marginBottom:12},countRow:{borderBottomWidth:1,borderTopWidth:1,borderColor:LINE,paddingVertical:9,flexDirection:'row',justifyContent:'space-between'},postActions:{flexDirection:'row',justifyContent:'space-around',paddingTop:12},action:{fontSize:13,color:MUTED,fontWeight:'600'},commentLine:{textAlign:'right',color:DARK,backgroundColor:BG,borderRadius:8,padding:8,marginTop:6},person:{backgroundColor:'#FFFFFF',borderRadius:15,padding:14,marginBottom:10,borderWidth:1,borderColor:'#D7E2F1',flexDirection:'row',alignItems:'center',gap:12},friendBtn:{backgroundColor:'#E8EFF7',padding:8,borderRadius:6,alignSelf:'flex-end',marginTop:8},friendBtnText:{color:BLUE,fontWeight:'bold',fontSize:12},empty:{backgroundColor:'#EAF2FF',borderRadius:10,padding:35,alignItems:'center',marginTop:20},emptyIcon:{fontSize:45,color:BLUE,marginBottom:10},profileCard:{backgroundColor:'#FFFFFF',borderRadius:18,padding:22,alignItems:'center',marginBottom:10},profileName:{fontSize:20,fontWeight:'bold',color:DARK,marginTop:10},profileBio:{color:DARK,marginVertical:9},editCard:{backgroundColor:'#FFFFFF',borderRadius:16,padding:15,borderWidth:1,borderColor:'#D7E2F1',marginBottom:12},field:{backgroundColor:'#DCE9FF',borderRadius:12,padding:13,textAlign:'right',fontSize:16,fontWeight:'600',color:'#071B49',marginTop:10,borderWidth:1,borderColor:'#B9CDED'},primary:{backgroundColor:BLUE,padding:13,borderRadius:8,alignItems:'center',marginTop:14},primaryText:{color:WHITE,fontWeight:'bold'},logout:{alignItems:'center',padding:14},commentBox:{backgroundColor:'#EAF2FF',padding:9,flexDirection:'row',alignItems:'center',gap:7},primarySmall:{backgroundColor:BLUE,padding:11,borderRadius:7},bottom:{height:40,backgroundColor:'#071B49',borderTopWidth:1,borderColor:'#D8B65A',flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8},bottomBrand:{color:'#F5C85B',fontWeight:'bold'},bottomText:{color:'#E2ECFF',fontSize:11},authTop:{backgroundColor:'rgba(7,27,73,0.35)',padding:30,alignItems:'center'},authLogo:{fontSize:34,fontWeight:'900',color:WHITE},authTag:{color:'#F4E8C8',marginTop:4},authWrap:{flexGrow:1,justifyContent:'center',padding:18,paddingBottom:30},authCard:{backgroundColor:'#EAF2FF',borderRadius:14,padding:20},authTitle:{fontSize:23,fontWeight:'bold',color:DARK,textAlign:'center'},authSub:{fontSize:13,color:MUTED,textAlign:'center',marginVertical:8},authLinks:{flexDirection:'row',justifyContent:'space-between',marginTop:17},link:{color:BLUE,fontWeight:'bold',fontSize:13},notice:{backgroundColor:'#E8F5E9',color:'#1B5E20',padding:10,borderRadius:8,textAlign:'right',marginTop:12,fontSize:12},disclaimer:{color:MUTED,fontSize:11,textAlign:'center',marginTop:18,lineHeight:18}
});

export default function App(){return <AppContent/>;}
