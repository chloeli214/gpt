#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
@interface Check : NSObject <WKNavigationDelegate,WKScriptMessageHandler>
@property (strong) WKWebView *web;
@end
@implementation Check
-(void)userContentController:(WKUserContentController*)c didReceiveScriptMessage:(WKScriptMessage*)msg {NSLog(@"%@",msg.body);}
-(void) webView:(WKWebView *)web didFailNavigation:(WKNavigation *)nav withError:(NSError *)error {NSLog(@"Failed %@",error.localizedDescription);exit(2);}
-(void) webView:(WKWebView *)web didFailProvisionalNavigation:(WKNavigation *)nav withError:(NSError *)error {NSLog(@"Navigation failed %@",error.localizedDescription);exit(2);}
-(void) webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)nav {
 if(![web.URL.absoluteString isEqualToString:@"https://chloeli214.github.io/gpt/"]){NSLog(@"Unexpected host or redirect");exit(3);}
 NSLog(@"Document loaded");
 NSString *test=[NSString stringWithContentsOfFile:@"tests/free-webkit.js" encoding:NSUTF8StringEncoding error:nil];
 [web callAsyncJavaScript:test arguments:@{} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError *err){
  if(err){NSLog(@"WebKit test failed %@",err);exit(2);}
  NSLog(@"WebKit result %@",result);
  exit([result hasPrefix:@"Passed"]?0:1);
 }];
}
@end
int main(void){
 @autoreleasepool {
  [NSApplication sharedApplication];
  [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
  Check *check=[Check new];
  WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
  cfg.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
  cfg.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeNone;
  [cfg.userContentController addScriptMessageHandler:check name:@"progressTest"];
  NSString *guard=@"window.testErrors=[];addEventListener('error',e=>{if(e.message)testErrors.push(e.message)}); const sendStatic=fetch.bind(window);window.fetch=(u,p={})=>{if(!new URL(u,location.href).href.startsWith('https://chloeli214.github.io/gpt/')||(p.method&&p.method!=='GET')){testErrors.push('non-static request');throw Error('blocked')};return sendStatic(u,p)}";
  [cfg.userContentController addUserScript:[[WKUserScript alloc] initWithSource:guard injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
  check.web=[[WKWebView alloc]initWithFrame:NSMakeRect(0,0,390,844) configuration:cfg];
  check.web.navigationDelegate=check;
  NSWindow *window=[[NSWindow alloc] initWithContentRect:NSMakeRect(-2000,-2000,390,844) styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
  window.contentView=check.web;
  [window orderBack:nil];
  [check.web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"https://chloeli214.github.io/gpt/"]]];
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW,68*NSEC_PER_SEC),dispatch_get_main_queue(),^{NSLog(@"Test timed out: %@",window.contentView);exit(4);});
  [NSApp run];
 }
 return 0;
}
